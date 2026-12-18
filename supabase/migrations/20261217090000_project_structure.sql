-- Project structure and money (plan Phase 3).
--
-- Milestones are both a project's structure and its fee schedule: each is a dated checkpoint that
-- tasks belong to, optionally carrying a slice of the fee. An invoice can bill one milestone; the
-- milestone's state (reached, invoiced, paid) is read from that invoice, so voiding or deleting the
-- invoice releases it without any bookkeeping.
--
-- Tasks gain a milestone and a "blocked by" link. Progress is weighted by each task's estimate.
--
-- Projects gain an out-of-scope note, a write-off (with its reason) for fee that will never be
-- invoiced, and a transient change_reason that the change log reads and clears.
--
-- `events` starts here as the project's change log (fee, dates, status, write-off). Phase 5 adds
-- invoices, payments, tasks and notes to the same table.
--
-- Additive only: no column is dropped and no existing data is rewritten.

begin;

-- ---------------------------------------------------------------------------
-- 0. Projects: scope, write-off, change reason
-- ---------------------------------------------------------------------------
alter table public.projects add column if not exists out_of_scope text;
alter table public.projects add column if not exists written_off numeric(12,2) not null default 0;
alter table public.projects add column if not exists written_off_reason text;
-- Set alongside a change to the fee or dates; the change log takes it and clears it, so it's never stored
alter table public.projects add column if not exists change_reason text;

alter table public.projects drop constraint if exists projects_scope_check;
alter table public.projects add constraint projects_scope_check check (
    (out_of_scope is null or char_length(out_of_scope) <= 4000)
    and written_off >= 0
    and (written_off_reason is null or char_length(written_off_reason) <= 500)
    and (change_reason is null or char_length(change_reason) <= 500)
);

-- ---------------------------------------------------------------------------
-- 1. Milestones
-- ---------------------------------------------------------------------------
create table if not exists public.milestones (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    project_id uuid not null references public.projects(id) on delete cascade,
    title text not null,
    due_date date,
    amount numeric(12,2),
    position integer not null default 0,
    reached_on date,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint milestones_title_check check (char_length(btrim(title)) between 1 and 120),
    constraint milestones_amount_check check (amount is null or amount > 0)
);

create index if not exists milestones_project_id_idx on public.milestones (project_id, position);
create index if not exists milestones_user_id_idx on public.milestones (user_id);

alter table public.milestones enable row level security;
drop policy if exists milestones_select_own on public.milestones;
create policy milestones_select_own on public.milestones
    for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists milestones_insert_own on public.milestones;
create policy milestones_insert_own on public.milestones
    for insert to authenticated with check (
        user_id = (select auth.uid())
        and project_id in (select id from public.projects where user_id = (select auth.uid()))
    );
drop policy if exists milestones_update_own on public.milestones;
create policy milestones_update_own on public.milestones
    for update to authenticated using (user_id = (select auth.uid()))
    with check (
        user_id = (select auth.uid())
        and project_id in (select id from public.projects where user_id = (select auth.uid()))
    );
drop policy if exists milestones_delete_own on public.milestones;
create policy milestones_delete_own on public.milestones
    for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.milestones_touch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

drop trigger if exists milestones_touch_trigger on public.milestones;
create trigger milestones_touch_trigger
    before update on public.milestones
    for each row execute function public.milestones_touch();

-- An invoice can bill one milestone of its own project, and a milestone has at most one live invoice
alter table public.invoices add column if not exists milestone_id uuid references public.milestones(id) on delete set null;
create index if not exists invoices_milestone_id_idx on public.invoices (milestone_id) where milestone_id is not null;
create unique index if not exists invoices_one_live_per_milestone
    on public.invoices (milestone_id) where milestone_id is not null and status <> 'void';

create or replace function public.invoices_check_milestone()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    if new.milestone_id is not null
        and not exists (select 1 from milestones m where m.id = new.milestone_id and m.project_id = new.project_id) then
        raise exception 'That milestone belongs to another project' using errcode = '23514';
    end if;
    return new;
end;
$$;

drop trigger if exists invoices_check_milestone_trigger on public.invoices;
create trigger invoices_check_milestone_trigger
    before insert or update of milestone_id, project_id on public.invoices
    for each row execute function public.invoices_check_milestone();

-- ---------------------------------------------------------------------------
-- 2. Tasks: milestone, blocked by, estimate-weighted progress
-- ---------------------------------------------------------------------------
alter table public.tasks add column if not exists milestone_id uuid references public.milestones(id) on delete set null;
alter table public.tasks add column if not exists blocked_by uuid references public.tasks(id) on delete set null;
create index if not exists tasks_milestone_id_idx on public.tasks (milestone_id) where milestone_id is not null;
create index if not exists tasks_blocked_by_idx on public.tasks (blocked_by) where blocked_by is not null;

alter table public.tasks drop constraint if exists tasks_not_blocked_by_self;
alter table public.tasks add constraint tasks_not_blocked_by_self check (blocked_by is null or blocked_by <> id);

-- A task's milestone and blocker are in its own project, and "blocked by" never loops back on itself
create or replace function public.tasks_check_links()
returns trigger
language plpgsql
set search_path = public
as $$
declare
    v_cursor uuid := new.blocked_by;
    v_steps integer := 0;
begin
    if new.milestone_id is not null
        and not exists (select 1 from milestones m where m.id = new.milestone_id and m.project_id = new.project_id) then
        raise exception 'That milestone belongs to another project' using errcode = '23514';
    end if;

    if new.blocked_by is not null then
        if not exists (select 1 from tasks t where t.id = new.blocked_by and t.project_id = new.project_id) then
            raise exception 'A task can only wait on a task in the same project' using errcode = '23514';
        end if;
        while v_cursor is not null loop
            if v_cursor = new.id then
                raise exception 'That would make these tasks wait on each other' using errcode = '23514';
            end if;
            v_steps := v_steps + 1;
            exit when v_steps > 1000;
            select blocked_by into v_cursor from tasks where id = v_cursor;
        end loop;
    end if;
    return new;
end;
$$;

drop trigger if exists tasks_check_links_trigger on public.tasks;
create trigger tasks_check_links_trigger
    before insert or update of milestone_id, blocked_by, project_id on public.tasks
    for each row execute function public.tasks_check_links();

-- Progress is the estimated work done. A task without an estimate counts as the project's average
-- estimate, so with no estimates at all every task weighs the same (as before).
create or replace function public.project_progress_from_tasks(p_project uuid)
returns void
language sql
set search_path = public
as $$
    update projects
    set progress = sub.pct
    from (
        with t as (
            select status, nullif(coalesce(estimated_hours, 0), 0) as est
            from tasks where project_id = p_project
        ), a as (
            select coalesce(avg(est), 1) as avg_est from t
        )
        select round(
            100.0 * coalesce(sum(coalesce(t.est, a.avg_est)) filter (where t.status = 'done'), 0)
            / nullif(sum(coalesce(t.est, a.avg_est)), 0)
        ) as pct
        from t cross join a
        having count(*) > 0
    ) sub
    where projects.id = p_project;
$$;

create or replace function public.tasks_sync_project_progress()
returns trigger
language plpgsql
set search_path = public
as $$
begin
    if tg_op in ('UPDATE', 'DELETE') then
        perform project_progress_from_tasks(old.project_id);
    end if;
    if tg_op in ('INSERT', 'UPDATE') and (
        tg_op = 'INSERT'
        or new.project_id is distinct from old.project_id
        or new.status is distinct from old.status
        or new.estimated_hours is distinct from old.estimated_hours
    ) then
        perform project_progress_from_tasks(new.project_id);
    end if;
    return null;
end;
$$;

drop trigger if exists tasks_sync_project_progress_trigger on public.tasks;
create trigger tasks_sync_project_progress_trigger
    after insert or delete or update of status, project_id, estimated_hours on public.tasks
    for each row execute function public.tasks_sync_project_progress();

-- ---------------------------------------------------------------------------
-- 3. Events: the project's change log (extended to the rest of the app in Phase 5)
-- ---------------------------------------------------------------------------
create table if not exists public.events (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id) on delete cascade,
    occurred_at timestamptz not null default now(),
    kind text not null,
    client_id uuid references public.clients(id) on delete set null,
    project_id uuid references public.projects(id) on delete cascade,
    invoice_id uuid references public.invoices(id) on delete set null,
    task_id uuid references public.tasks(id) on delete set null,
    data jsonb not null default '{}'::jsonb,
    constraint events_kind_check check (kind ~ '^[a-z_]+\.[a-z_]+$')
);

create index if not exists events_user_occurred_idx on public.events (user_id, occurred_at desc);
create index if not exists events_project_occurred_idx on public.events (project_id, occurred_at desc) where project_id is not null;

-- Append-only for people: read your own; only the database's triggers write
alter table public.events enable row level security;
drop policy if exists events_select_own on public.events;
create policy events_select_own on public.events
    for select to authenticated using (user_id = (select auth.uid()));

-- Fee, date, status and write-off changes, each with the reason given (if any)
create or replace function public.projects_record_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_reason text := nullif(btrim(coalesce(new.change_reason, '')), '');
begin
    new.change_reason := null;
    if tg_op = 'INSERT' then
        return new;
    end if;

    if coalesce(new.value, 0) is distinct from coalesce(old.value, 0) then
        insert into events (user_id, kind, client_id, project_id, data)
        values (new.user_id, 'project.fee_changed', new.client_id, new.id, jsonb_build_object(
            'from', coalesce(old.value, 0), 'to', coalesce(new.value, 0), 'currency', coalesce(new.currency, old.currency), 'reason', v_reason
        ));
    end if;

    if new.start_date is distinct from old.start_date or new.due_date is distinct from old.due_date then
        insert into events (user_id, kind, client_id, project_id, data)
        values (new.user_id, 'project.dates_changed', new.client_id, new.id, jsonb_build_object(
            'start_from', old.start_date, 'start_to', new.start_date,
            'due_from', old.due_date, 'due_to', new.due_date, 'reason', v_reason
        ));
    end if;

    if new.status is distinct from old.status then
        insert into events (user_id, kind, client_id, project_id, data)
        values (new.user_id, 'project.status_changed', new.client_id, new.id, jsonb_build_object(
            'from', old.status, 'to', new.status
        ));
    end if;

    if new.written_off is distinct from old.written_off then
        insert into events (user_id, kind, client_id, project_id, data)
        values (new.user_id, 'project.written_off', new.client_id, new.id, jsonb_build_object(
            'from', old.written_off, 'to', new.written_off, 'currency', new.currency,
            'reason', coalesce(nullif(btrim(coalesce(new.written_off_reason, '')), ''), v_reason)
        ));
    end if;

    return new;
end;
$$;

drop trigger if exists projects_record_changes_trigger on public.projects;
create trigger projects_record_changes_trigger
    before insert or update on public.projects
    for each row execute function public.projects_record_changes();

-- ---------------------------------------------------------------------------
-- 4. Invoices can bill a milestone
-- ---------------------------------------------------------------------------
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

    return v_id;
end;
$$;

-- Moving an invoice to another project lets go of its milestone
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
        milestone_id = case when (p_invoice->>'project_id')::uuid is distinct from project_id then null else milestone_id end,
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

-- ---------------------------------------------------------------------------
-- 5. Close out a project in one step
-- ---------------------------------------------------------------------------
-- Completes the project (or applies the checklist to one already completed): the completed date,
-- optionally ticking off its open tasks on that day, and optionally writing off fee that won't be
-- invoiced. One transaction, so a closure is never half applied.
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

grant execute on function public.close_project(uuid, date, boolean, numeric, text) to authenticated;
revoke execute on function public.close_project(uuid, date, boolean, numeric, text) from anon;

-- ---------------------------------------------------------------------------
-- 6. Existing progress follows the new weighting
-- ---------------------------------------------------------------------------
select public.project_progress_from_tasks(p.id)
from public.projects p
where exists (select 1 from public.tasks t where t.project_id = p.id);

-- ---------------------------------------------------------------------------
-- 7. Trigger functions aren't API endpoints
-- ---------------------------------------------------------------------------
revoke execute on function public.milestones_touch() from public, anon, authenticated;
revoke execute on function public.invoices_check_milestone() from public, anon, authenticated;
revoke execute on function public.tasks_check_links() from public, anon, authenticated;
revoke execute on function public.tasks_sync_project_progress() from public, anon, authenticated;
revoke execute on function public.projects_record_changes() from public, anon, authenticated;

commit;
