-- Phase 4: expenses.
-- Money spent on a project: a cost against its margin, and when rebillable, a line on the next
-- invoice. Once billed an expense is fixed like billed time; voiding or deleting the invoice
-- releases it. Receipts live in a private bucket, one folder per user, read through signed links.
-- Also folds "mark open milestones reached" into close_project, so a closure is one transaction.
begin;

-- ---------------------------------------------------------------------------
-- 1. Expenses
-- ---------------------------------------------------------------------------
create table if not exists public.expenses (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    -- Like time entries, expenses keep a project from being deleted: archive it instead
    project_id uuid not null references public.projects(id) on delete restrict,
    invoice_id uuid references public.invoices(id) on delete set null,
    spent_on date not null,
    description text not null,
    category text,
    amount numeric(12,2) not null,
    currency text not null,
    rebillable boolean not null default false,
    receipt_path text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint expenses_description_check check (char_length(btrim(description)) between 1 and 200),
    constraint expenses_category_check check (category is null or char_length(category) <= 60),
    constraint expenses_amount_check check (amount > 0 and amount <= 100000000),
    constraint expenses_currency_check check (currency ~ '^[A-Z]{3}$'),
    constraint expenses_receipt_check check (receipt_path is null or char_length(receipt_path) <= 300),
    -- Only rebillable expenses go on an invoice
    constraint expenses_billed_rebillable check (invoice_id is null or rebillable)
);

create index if not exists expenses_user_id_idx on public.expenses (user_id);
create index if not exists expenses_project_spent_idx on public.expenses (project_id, spent_on desc);
create index if not exists expenses_invoice_id_idx on public.expenses (invoice_id) where invoice_id is not null;

alter table public.expenses enable row level security;

drop policy if exists expenses_select_own on public.expenses;
create policy expenses_select_own on public.expenses
    for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists expenses_insert_own on public.expenses;
create policy expenses_insert_own on public.expenses
    for insert to authenticated with check (
        user_id = (select auth.uid())
        and project_id in (select id from public.projects where user_id = (select auth.uid()))
        and (receipt_path is null or split_part(receipt_path, '/', 1) = (select auth.uid())::text)
    );
drop policy if exists expenses_update_own on public.expenses;
create policy expenses_update_own on public.expenses
    for update to authenticated using (user_id = (select auth.uid()))
    with check (
        user_id = (select auth.uid())
        and project_id in (select id from public.projects where user_id = (select auth.uid()))
        and (receipt_path is null or split_part(receipt_path, '/', 1) = (select auth.uid())::text)
    );
drop policy if exists expenses_delete_own on public.expenses;
create policy expenses_delete_own on public.expenses
    for delete to authenticated using (user_id = (select auth.uid()));

drop trigger if exists expenses_touch_trigger on public.expenses;
create trigger expenses_touch_trigger
    before update on public.expenses
    for each row execute function public.milestones_touch();

-- An expense on an invoice keeps what the client was billed: only its description, category and
-- receipt can change. It's released by voiding or deleting the invoice, or taken off a draft.
create or replace function public.expenses_lock_billed()
returns trigger
language plpgsql
set search_path = public
as $$
declare
    v_status text;
begin
    if tg_op = 'DELETE' then
        if old.invoice_id is not null then
            raise exception 'This expense is billed on an invoice; void or delete that invoice first' using errcode = '55000';
        end if;
        return old;
    end if;
    if old.invoice_id is null then
        return new;
    end if;

    select status into v_status from invoices where id = old.invoice_id;

    if new.invoice_id is distinct from old.invoice_id then
        if pg_trigger_depth() = 1 and v_status in ('sent', 'paid') then
            raise exception 'This expense is billed on a sent invoice; void that invoice to release it' using errcode = '55000';
        end if;
        return new;
    end if;

    if new.amount is distinct from old.amount
        or new.currency is distinct from old.currency
        or new.spent_on is distinct from old.spent_on
        or new.project_id is distinct from old.project_id
        or new.rebillable is distinct from old.rebillable then
        raise exception 'This expense is billed on an invoice; only its description, category and receipt can change' using errcode = '55000';
    end if;
    return new;
end;
$$;

drop trigger if exists expenses_lock_billed_trigger on public.expenses;
create trigger expenses_lock_billed_trigger
    before update or delete on public.expenses
    for each row execute function public.expenses_lock_billed();

-- Voiding an invoice returns its time and its expenses to "not invoiced"
create or replace function public.invoices_release_time_on_void()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    if new.status = 'void' and old.status <> 'void' then
        update time_entries set invoice_id = null where invoice_id = new.id;
        update expenses set invoice_id = null where invoice_id = new.id;
    end if;
    return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Invoices bill rebillable expenses (a new optional argument, so the old signature goes)
-- ---------------------------------------------------------------------------
drop function if exists public.create_invoice(jsonb, jsonb, uuid[]);
create or replace function public.create_invoice(
    p_invoice jsonb,
    p_line_items jsonb,
    p_time_entry_ids uuid[] default '{}'::uuid[],
    p_expense_ids uuid[] default '{}'::uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_id uuid := gen_random_uuid();
    v_project uuid := (p_invoice->>'project_id')::uuid;
    v_discount_type text := coalesce(p_invoice->>'discount_type', 'flat');
    v_discount_value numeric := coalesce((p_invoice->>'discount_value')::numeric, 0);
    v_tax_rate numeric := coalesce((p_invoice->>'tax_rate')::numeric, 0);
    v_totals record;
    v_linked integer;
begin
    if jsonb_typeof(p_line_items) <> 'array' or jsonb_array_length(p_line_items) = 0 then
        raise exception 'An invoice needs at least one line item' using errcode = '22023';
    end if;
    if coalesce(p_invoice->>'status', 'draft') not in ('draft', 'sent') then
        raise exception 'New invoices must be draft or sent' using errcode = '22023';
    end if;

    select * into v_totals from invoice_totals(p_line_items, v_discount_type, v_discount_value, v_tax_rate);

    insert into invoices (
        id, user_id, project_id, client_id, milestone_id, code, currency, status,
        issue_date, due_date, notes,
        discount_type, discount_value, discount_amount,
        tax_label, tax_rate, tax_amount, tax_note,
        subtotal, total
    ) values (
        v_id,
        auth.uid(),
        v_project,
        (p_invoice->>'client_id')::uuid,
        nullif(p_invoice->>'milestone_id', '')::uuid,
        p_invoice->>'code',
        p_invoice->>'currency',
        coalesce(p_invoice->>'status', 'draft'),
        (p_invoice->>'issue_date')::date,
        (p_invoice->>'due_date')::date,
        nullif(p_invoice->>'notes', ''),
        v_discount_type,
        v_discount_value,
        nullif(v_totals.discount_amount, 0),
        nullif(btrim(coalesce(p_invoice->>'tax_label', '')), ''),
        v_tax_rate,
        v_totals.tax_amount,
        nullif(btrim(coalesce(p_invoice->>'tax_note', '')), ''),
        v_totals.subtotal,
        v_totals.total
    );

    perform replace_invoice_line_items(v_id, p_line_items);

    if coalesce(cardinality(p_time_entry_ids), 0) > 0 then
        update time_entries
        set invoice_id = v_id
        where id = any(p_time_entry_ids)
          and user_id = auth.uid()
          and project_id = v_project
          and invoice_id is null
          and coalesce(billable, true);
        get diagnostics v_linked = row_count;
        if v_linked <> cardinality(p_time_entry_ids) then
            raise exception 'Some of this time has already been invoiced' using errcode = 'P0003';
        end if;
    end if;

    if coalesce(cardinality(p_expense_ids), 0) > 0 then
        update expenses
        set invoice_id = v_id
        where id = any(p_expense_ids)
          and user_id = auth.uid()
          and project_id = v_project
          and invoice_id is null
          and rebillable;
        get diagnostics v_linked = row_count;
        if v_linked <> cardinality(p_expense_ids) then
            raise exception 'Some of these expenses have already been invoiced' using errcode = 'P0004';
        end if;
    end if;

    return v_id;
end;
$$;

grant execute on function public.create_invoice(jsonb, jsonb, uuid[], uuid[]) to authenticated;
revoke execute on function public.create_invoice(jsonb, jsonb, uuid[], uuid[]) from public, anon;

-- ---------------------------------------------------------------------------
-- 3. Receipts: a private bucket, each user reads and writes only their own folder
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 10485760, array['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "Receipt owners can read" on storage.objects;
create policy "Receipt owners can read" on storage.objects
    for select to authenticated
    using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Receipt owners can upload" on storage.objects;
create policy "Receipt owners can upload" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Receipt owners can replace" on storage.objects;
create policy "Receipt owners can replace" on storage.objects
    for update to authenticated
    using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Receipt owners can delete" on storage.objects;
create policy "Receipt owners can delete" on storage.objects
    for delete to authenticated
    using (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- 4. Closing a project also marks its open milestones reached, in the same transaction
-- ---------------------------------------------------------------------------
create or replace function public.close_project(
    p_project_id uuid,
    p_completed_on date,
    p_finish_open_tasks boolean default false,
    p_write_off numeric default null,
    p_write_off_reason text default null
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_project record;
begin
    select id, status, value, written_off into v_project
    from projects where id = p_project_id and user_id = auth.uid()
    for update;
    if not found then
        raise exception 'Project not found' using errcode = 'P0002';
    end if;
    if p_completed_on is null then
        raise exception 'Enter the day the project finished' using errcode = '22023';
    end if;
    if p_write_off is not null and (p_write_off < 0 or p_write_off > coalesce(v_project.value, 0)) then
        raise exception 'The write-off can''t be more than the fee' using errcode = '22023';
    end if;

    if coalesce(p_finish_open_tasks, false) then
        update tasks set status = 'done', completed_date = p_completed_on
        where project_id = p_project_id and coalesce(status, 'todo') <> 'done';
        update milestones set reached_on = p_completed_on
        where project_id = p_project_id and reached_on is null;
    end if;

    update projects set
        status = 'completed',
        completed_date = p_completed_on,
        written_off = coalesce(round(p_write_off, 2), written_off),
        written_off_reason = case
            when p_write_off is null then written_off_reason
            when p_write_off = 0 then null
            else nullif(btrim(coalesce(p_write_off_reason, '')), '')
        end
    where id = p_project_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Sandboxes clear expenses before projects (expenses keep a project from being deleted)
-- ---------------------------------------------------------------------------
create or replace function public.reset_demo_workspace()
returns void
language plpgsql
set search_path = public
as $$
declare
    v_uid uuid := auth.uid();
begin
    if v_uid is null
        or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is not true
    then
        raise exception 'Only demo sessions can be reset' using errcode = '42501';
    end if;

    delete from invoices where user_id = v_uid;
    delete from time_entries where user_id = v_uid;
    delete from expenses where user_id = v_uid;
    delete from projects where user_id = v_uid;
    delete from clients where user_id = v_uid;

    perform seed_demo_workspace();
end;
$$;

create or replace function public.delete_expired_demo_users()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    expired uuid[];
begin
    select array_agg(id)
    into expired
    from auth.users
    where is_anonymous
      and created_at < now() - interval '24 hours';

    if expired is null then
        return;
    end if;

    delete from public.invoices where user_id = any (expired);
    delete from public.time_entries where user_id = any (expired);
    delete from public.expenses where user_id = any (expired);
    delete from auth.users where id = any (expired);
end;
$$;

revoke all on function public.delete_expired_demo_users() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Trigger functions aren't API endpoints
-- ---------------------------------------------------------------------------
revoke execute on function public.expenses_lock_billed() from public, anon, authenticated;
revoke execute on function public.invoices_release_time_on_void() from public, anon, authenticated;

commit;
