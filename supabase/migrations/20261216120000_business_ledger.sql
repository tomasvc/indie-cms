-- Business ledger (16 Dec 2026), from the freelancer simulation audit:
--   1. Payments: an invoice can be paid in parts. Each payment is a row; the invoice's
--      amount_paid, status, paid_date and payment_method follow from them.
--   2. Tax: one tax line per invoice (label and rate), applied after the discount.
--      Settings hold the default; a client can be standard, reverse charge or exempt.
--   3. Revisions: a sent invoice is edited only as an explicit revision, which is counted
--      and dated. An invoice with a payment can't be edited, voided or moved to draft.
--   4. Billed time is fixed: hours, date, rate and project can't change while the
--      time is on a sent or paid invoice, and billed time can't be deleted.
--   5. Reminders are recorded on the invoice.
--   6. Client defaults (currency, payment terms, tax) and invoice settings on the profile.
--   7. A project's completed date follows its status.
--
-- Additive only: existing paid invoices are backfilled as one payment each.

begin;

-- ---------------------------------------------------------------------------
-- 0. New columns
-- ---------------------------------------------------------------------------
alter table public.invoices add column if not exists amount_paid numeric(12,2) not null default 0;
alter table public.invoices add column if not exists tax_label text;
alter table public.invoices add column if not exists tax_rate numeric(5,2) not null default 0;
alter table public.invoices add column if not exists tax_amount numeric(12,2) not null default 0;
alter table public.invoices add column if not exists tax_note text;
alter table public.invoices add column if not exists revision integer not null default 0;
alter table public.invoices add column if not exists revised_at timestamptz;
alter table public.invoices add column if not exists last_reminded_at timestamptz;
update public.invoices set reminder_count = 0 where reminder_count is null;
alter table public.invoices alter column reminder_count set default 0;
alter table public.invoices alter column reminder_count set not null;

alter table public.clients add column if not exists currency text;
alter table public.clients add column if not exists payment_terms_days integer;
alter table public.clients add column if not exists tax_treatment text not null default 'standard';

alter table public.profiles add column if not exists payment_details text;
alter table public.profiles add column if not exists payment_terms_days integer;
alter table public.profiles add column if not exists tax_label text;
alter table public.profiles add column if not exists tax_rate numeric(5,2);
alter table public.profiles add column if not exists reverse_charge_note text;

alter table public.clients drop constraint if exists clients_currency_check;
alter table public.clients add constraint clients_currency_check check (currency is null or currency ~ '^[A-Z]{3}$');
alter table public.clients drop constraint if exists clients_payment_terms_check;
alter table public.clients add constraint clients_payment_terms_check check (payment_terms_days is null or payment_terms_days between 0 and 365);
alter table public.clients drop constraint if exists clients_tax_treatment_check;
alter table public.clients add constraint clients_tax_treatment_check check (tax_treatment in ('standard', 'reverse_charge', 'exempt'));

alter table public.profiles drop constraint if exists profiles_payment_terms_check;
alter table public.profiles add constraint profiles_payment_terms_check check (payment_terms_days is null or payment_terms_days between 0 and 365);
alter table public.profiles drop constraint if exists profiles_tax_rate_check;
alter table public.profiles add constraint profiles_tax_rate_check check (tax_rate is null or tax_rate between 0 and 100);

alter table public.invoices drop constraint if exists invoices_tax_check;
alter table public.invoices add constraint invoices_tax_check check (tax_rate between 0 and 100 and tax_amount >= 0);

-- The total is the subtotal, less the discount, plus tax.
alter table public.invoices drop constraint if exists invoices_totals_check;
alter table public.invoices add constraint invoices_totals_check check (
    subtotal >= 0
    and coalesce(discount_amount, 0) between 0 and subtotal
    and total = subtotal - coalesce(discount_amount, 0) + tax_amount
);

alter table public.invoices drop constraint if exists invoices_amount_paid_check;
alter table public.invoices add constraint invoices_amount_paid_check check (
    amount_paid >= 0 and amount_paid <= total
    -- Money received keeps an invoice on record: it can't be a draft or void
    and (amount_paid = 0 or status in ('sent', 'paid'))
);

-- ---------------------------------------------------------------------------
-- 1. Payments
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    invoice_id uuid not null references public.invoices(id) on delete cascade,
    amount numeric(12,2) not null,
    paid_on date not null,
    method text,
    note text,
    created_at timestamptz not null default now(),
    constraint payments_amount_check check (amount >= 0),
    constraint payments_method_check check (method is null or method in ('bank_transfer', 'stripe', 'paypal', 'cash', 'other')),
    constraint payments_note_check check (note is null or char_length(note) <= 500)
);

create index if not exists payments_invoice_id_idx on public.payments (invoice_id);
create index if not exists payments_user_id_paid_on_idx on public.payments (user_id, paid_on);

-- Read your own; writes go through record_payment and remove_payment, which validate them.
alter table public.payments enable row level security;
drop policy if exists payments_select_own on public.payments;
create policy payments_select_own on public.payments
    for select to authenticated using (user_id = (select auth.uid()));

-- Backfill: each paid invoice was paid in one payment.
insert into public.payments (user_id, invoice_id, amount, paid_on, method, created_at)
select i.user_id, i.id, i.total, i.paid_date, i.payment_method, coalesce(i.updated_at, now())
from public.invoices i
where i.status = 'paid'
  and not exists (select 1 from public.payments p where p.invoice_id = i.id);

update public.invoices set amount_paid = total where status = 'paid' and amount_paid = 0;

-- The invoice's payment state follows its payments. Only this function (and the backfill above)
-- may change amount_paid, or move an invoice into or out of "paid".
create or replace function public.invoice_sync_payments(p_invoice uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
    v_paid numeric;
    v_count integer;
    v_last date;
    v_method text;
    v_total numeric;
    v_settled boolean;
begin
    select coalesce(sum(amount), 0), count(*), max(paid_on)
    into v_paid, v_count, v_last
    from payments where invoice_id = p_invoice;

    select method into v_method
    from payments where invoice_id = p_invoice
    order by paid_on desc, created_at desc
    limit 1;

    select total into v_total from invoices where id = p_invoice;
    if not found then
        return; -- the invoice is being deleted
    end if;
    v_settled := v_count > 0 and v_paid >= v_total;

    perform set_config('app.ledger_sync', 'on', true);
    update invoices set
        amount_paid = v_paid,
        status = case when v_settled then 'paid' when status = 'paid' then 'sent' else status end,
        paid_date = case when v_settled then v_last end,
        payment_method = case when v_settled then v_method end
    where id = p_invoice;
    perform set_config('app.ledger_sync', 'off', true);
end;
$$;

revoke execute on function public.invoice_sync_payments(uuid) from public, anon, authenticated;

create or replace function public.payments_sync_invoice()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if tg_op in ('UPDATE', 'DELETE') then
        perform invoice_sync_payments(old.invoice_id);
    end if;
    if tg_op in ('INSERT', 'UPDATE') and (tg_op = 'INSERT' or new.invoice_id is distinct from old.invoice_id) then
        perform invoice_sync_payments(new.invoice_id);
    end if;
    return null;
end;
$$;

drop trigger if exists payments_sync_invoice_trigger on public.payments;
create trigger payments_sync_invoice_trigger
    after insert or update or delete on public.payments
    for each row execute function public.payments_sync_invoice();

-- Payment state can't be written directly on the invoice.
create or replace function public.invoices_guard_ledger()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    if current_setting('app.ledger_sync', true) = 'on' then
        return new;
    end if;

    if tg_op = 'INSERT' then
        if new.amount_paid <> 0 then
            raise exception 'Record payments with record_payment' using errcode = '42501';
        end if;
        return new; -- an invoice inserted as paid is given its payment after insert
    end if;

    if new.amount_paid is distinct from old.amount_paid
        or (new.status = 'paid') <> (old.status = 'paid')
        or new.paid_date is distinct from old.paid_date
        or new.payment_method is distinct from old.payment_method then
        raise exception 'Record or remove a payment to change what''s been paid' using errcode = '42501';
    end if;
    return new;
end;
$$;

drop trigger if exists invoices_guard_ledger_trigger on public.invoices;
create trigger invoices_guard_ledger_trigger
    before insert or update on public.invoices
    for each row execute function public.invoices_guard_ledger();

-- Inserting an invoice as paid (the demo seed, older scripts) records its payment.
create or replace function public.invoices_record_inserted_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if new.status = 'paid' then
        insert into payments (user_id, invoice_id, amount, paid_on, method)
        values (new.user_id, new.id, new.total, new.paid_date, new.payment_method);
    end if;
    return null;
end;
$$;

drop trigger if exists invoices_record_inserted_payment_trigger on public.invoices;
create trigger invoices_record_inserted_payment_trigger
    after insert on public.invoices
    for each row execute function public.invoices_record_inserted_payment();

-- Record money received. A draft that's paid was evidently sent, so it becomes sent first.
create or replace function public.record_payment(
    p_invoice_id uuid,
    p_amount numeric,
    p_paid_on date,
    p_method text default null,
    p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
    v_uid uuid := auth.uid();
    v_invoice record;
    v_amount numeric := round(p_amount, 2);
    v_balance numeric;
    v_id uuid;
begin
    if v_uid is null then
        raise exception 'Not signed in' using errcode = '42501';
    end if;

    select id, status, total, amount_paid into v_invoice
    from invoices where id = p_invoice_id and user_id = v_uid
    for update;
    if not found then
        raise exception 'Invoice not found' using errcode = 'P0002';
    end if;
    if v_invoice.status = 'void' then
        raise exception 'Void invoices can''t take a payment' using errcode = '55000';
    end if;
    if v_invoice.status = 'paid' then
        raise exception 'This invoice is already paid in full' using errcode = '55000';
    end if;

    v_balance := v_invoice.total - v_invoice.amount_paid;
    if p_paid_on is null then
        raise exception 'Enter the date it was paid' using errcode = '22023';
    end if;
    if v_amount is null or v_amount < 0 or (v_amount = 0 and v_balance > 0) then
        raise exception 'Enter the amount received' using errcode = '22023';
    end if;
    if v_amount > v_balance then
        raise exception 'That''s more than the balance of %', v_balance using errcode = 'P0004';
    end if;

    if v_invoice.status = 'draft' then
        update invoices set status = 'sent' where id = p_invoice_id;
    end if;

    insert into payments (user_id, invoice_id, amount, paid_on, method, note)
    values (v_uid, p_invoice_id, v_amount, p_paid_on, nullif(p_method, ''), nullif(btrim(coalesce(p_note, '')), ''))
    returning id into v_id;

    return v_id;
end;
$$;

create or replace function public.remove_payment(p_payment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    if auth.uid() is null then
        raise exception 'Not signed in' using errcode = '42501';
    end if;
    delete from payments where id = p_payment_id and user_id = auth.uid();
    if not found then
        raise exception 'Payment not found' using errcode = 'P0002';
    end if;
end;
$$;

revoke execute on function public.record_payment(uuid, numeric, date, text, text) from public, anon;
grant execute on function public.record_payment(uuid, numeric, date, text, text) to authenticated;
revoke execute on function public.remove_payment(uuid) from public, anon;
grant execute on function public.remove_payment(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Totals with tax, and create/update with tax and revisions
-- ---------------------------------------------------------------------------
drop function if exists public.invoice_totals(jsonb, text, numeric);
create or replace function public.invoice_totals(
    p_line_items jsonb,
    p_discount_type text,
    p_discount_value numeric,
    p_tax_rate numeric default 0
)
returns table (subtotal numeric, discount_amount numeric, tax_amount numeric, total numeric)
language sql
immutable
set search_path = public
as $$
    with s as (
        select coalesce(sum(round(round((li->>'quantity')::numeric, 2) * round((li->>'unit_price')::numeric, 2), 2)), 0) as subtotal
        from jsonb_array_elements(p_line_items) li
    ), d as (
        select
            s.subtotal,
            round(least(
                s.subtotal,
                case when p_discount_type = 'percent'
                     then s.subtotal * p_discount_value / 100
                     else p_discount_value end
            ), 2) as discount_amount
        from s
    ), t as (
        select d.subtotal, d.discount_amount,
               round((d.subtotal - d.discount_amount) * coalesce(p_tax_rate, 0) / 100, 2) as tax_amount
        from d
    )
    select t.subtotal, t.discount_amount, t.tax_amount, t.subtotal - t.discount_amount + t.tax_amount from t;
$$;

grant execute on function public.invoice_totals(jsonb, text, numeric, numeric) to authenticated;

create or replace function public.create_invoice(
    p_invoice jsonb,
    p_line_items jsonb,
    p_time_entry_ids uuid[] default '{}'::uuid[]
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
        id, user_id, project_id, client_id, code, currency, status,
        issue_date, due_date, notes,
        discount_type, discount_value, discount_amount,
        tax_label, tax_rate, tax_amount, tax_note,
        subtotal, total
    ) values (
        v_id,
        auth.uid(),
        v_project,
        (p_invoice->>'client_id')::uuid,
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

    return v_id;
end;
$$;

-- A sent invoice is changed only as a deliberate revision (p_revise), which is counted and dated.
-- Money received locks it: remove the payment first.
drop function if exists public.update_invoice(uuid, jsonb, jsonb);
create or replace function public.update_invoice(
    p_id uuid,
    p_invoice jsonb,
    p_line_items jsonb,
    p_revise boolean default false
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_discount_type text := coalesce(p_invoice->>'discount_type', 'flat');
    v_discount_value numeric := coalesce((p_invoice->>'discount_value')::numeric, 0);
    v_tax_rate numeric := coalesce((p_invoice->>'tax_rate')::numeric, 0);
    v_current record;
    v_totals record;
begin
    if jsonb_typeof(p_line_items) <> 'array' or jsonb_array_length(p_line_items) = 0 then
        raise exception 'An invoice needs at least one line item' using errcode = '22023';
    end if;

    select status, amount_paid into v_current from invoices where id = p_id for update;
    if not found then
        raise exception 'Invoice not found' using errcode = 'P0002';
    end if;
    if v_current.amount_paid > 0 or v_current.status = 'paid' then
        raise exception 'This invoice has a payment recorded' using errcode = '55000';
    end if;
    if v_current.status = 'void' then
        raise exception 'Void invoices can''t be edited' using errcode = '55002';
    end if;
    if v_current.status = 'sent' and not coalesce(p_revise, false) then
        raise exception 'This invoice has been sent; confirm the revision' using errcode = '55001';
    end if;

    select * into v_totals from invoice_totals(p_line_items, v_discount_type, v_discount_value, v_tax_rate);

    update invoices set
        project_id = (p_invoice->>'project_id')::uuid,
        client_id = (p_invoice->>'client_id')::uuid,
        code = p_invoice->>'code',
        currency = p_invoice->>'currency',
        issue_date = (p_invoice->>'issue_date')::date,
        due_date = (p_invoice->>'due_date')::date,
        notes = nullif(p_invoice->>'notes', ''),
        discount_type = v_discount_type,
        discount_value = v_discount_value,
        discount_amount = nullif(v_totals.discount_amount, 0),
        tax_label = nullif(btrim(coalesce(p_invoice->>'tax_label', '')), ''),
        tax_rate = v_tax_rate,
        tax_amount = v_totals.tax_amount,
        tax_note = nullif(btrim(coalesce(p_invoice->>'tax_note', '')), ''),
        subtotal = v_totals.subtotal,
        total = v_totals.total,
        revision = revision + case when v_current.status = 'sent' then 1 else 0 end,
        revised_at = case when v_current.status = 'sent' then now() else revised_at end,
        updated_at = now()
    where id = p_id;

    perform replace_invoice_line_items(p_id, p_line_items);
end;
$$;

grant execute on function public.create_invoice(jsonb, jsonb, uuid[]) to authenticated;
grant execute on function public.update_invoice(uuid, jsonb, jsonb, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Billed time is fixed
-- ---------------------------------------------------------------------------
create or replace function public.time_entries_lock_billed()
returns trigger
language plpgsql
set search_path = public
as $$
declare
    v_status text;
begin
    if tg_op = 'DELETE' then
        if old.invoice_id is not null then
            raise exception 'This time is billed on an invoice; void or delete that invoice first' using errcode = '55000';
        end if;
        return old;
    end if;
    if old.invoice_id is null then
        return new;
    end if;

    select status into v_status from invoices where id = old.invoice_id;

    -- Released by deleting or voiding the invoice (both arrive from another trigger: the foreign
    -- key's ON DELETE SET NULL and invoices_release_time_on_void), or taken off a draft: allowed.
    if new.invoice_id is distinct from old.invoice_id then
        if pg_trigger_depth() = 1 and v_status in ('sent', 'paid') then
            raise exception 'This time is billed on a sent invoice; void that invoice to release it' using errcode = '55000';
        end if;
        return new;
    end if;

    if new.hours is distinct from old.hours
        or new.rate is distinct from old.rate
        or new.entry_date is distinct from old.entry_date
        or new.project_id is distinct from old.project_id
        or coalesce(new.billable, true) is distinct from coalesce(old.billable, true) then
        raise exception 'This time is billed on an invoice; only its description and task can change' using errcode = '55000';
    end if;
    return new;
end;
$$;

drop trigger if exists time_entries_lock_billed_trigger on public.time_entries;
create trigger time_entries_lock_billed_trigger
    before update or delete on public.time_entries
    for each row execute function public.time_entries_lock_billed();

-- Billed time is now fixed, so sandboxes delete invoices (releasing their time) before time.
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
    delete from auth.users where id = any (expired);
end;
$$;

revoke all on function public.delete_expired_demo_users() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Shared invoice: tax, payments, revision and payment details
-- ---------------------------------------------------------------------------
create or replace function public.get_shared_invoice(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
    select jsonb_build_object(
        'invoice', jsonb_build_object(
            'code', i.code, 'status', i.status, 'currency', i.currency,
            'issue_date', i.issue_date, 'due_date', i.due_date, 'paid_date', i.paid_date,
            'subtotal', i.subtotal, 'discount_type', i.discount_type, 'discount_value', i.discount_value,
            'discount_amount', i.discount_amount,
            'tax_label', i.tax_label, 'tax_rate', i.tax_rate, 'tax_amount', i.tax_amount, 'tax_note', i.tax_note,
            'total', i.total, 'amount_paid', i.amount_paid, 'notes', i.notes,
            'revision', i.revision, 'revised_at', i.revised_at
        ),
        'items', coalesce((
            select jsonb_agg(jsonb_build_object(
                'description', li.description, 'quantity', li.quantity, 'unit', li.unit,
                'unit_price', li.unit_price, 'total', li.total
            ) order by li.position)
            from line_items li where li.invoice_id = i.id
        ), '[]'::jsonb),
        'from', jsonb_build_object(
            'full_name', p.full_name, 'company_name', p.company_name, 'address', p.address,
            'tax_id', p.tax_id, 'language', p.language, 'payment_details', p.payment_details,
            'email', (select u.email from auth.users u where u.id = i.user_id)
        ),
        'to', jsonb_build_object(
            'name', c.name, 'company', c.company, 'email', c.email,
            'address', c.address, 'country', c.country, 'vat_number', c.vat_number
        ),
        'project', pr.title
    )
    from invoices i
    left join profiles p on p.id = i.user_id
    left join clients c on c.id = i.client_id
    left join projects pr on pr.id = i.project_id
    where i.share_token = p_token and i.status <> 'void';
$$;

revoke execute on function public.get_shared_invoice(uuid) from public;
grant execute on function public.get_shared_invoice(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. A project's completed date follows its status
-- ---------------------------------------------------------------------------
create or replace function public.projects_stamp_completed_date()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    if new.status = 'completed' and new.completed_date is null then
        new.completed_date := current_date;
    elsif new.status in ('proposal', 'active', 'review')
        and (tg_op = 'INSERT' or old.status is distinct from new.status) then
        new.completed_date := null;
    end if;
    return new;
end;
$$;

drop trigger if exists projects_stamp_completed_date_trigger on public.projects;
create trigger projects_stamp_completed_date_trigger
    before insert or update of status on public.projects
    for each row execute function public.projects_stamp_completed_date();

commit;
