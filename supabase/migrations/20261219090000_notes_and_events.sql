-- Client relationship (plan Phase 5).
--
-- Notes: a log of calls, emails, meetings, decisions and plain notes, on a client or a project (a
-- project's note belongs to its client as well).
--
-- Events: the log that began in Phase 3 as the project change log now records what happens across
-- the app, at the time it happened: invoices sent, reminded, revised and voided; payments received;
-- tasks finished; milestones reached; notes logged; new clients and projects. Each event carries the
-- names it needs to read as a sentence, so it stays readable after the record changes.
--
-- Last contact keeps itself: it's the latest contact event for the client (a note other than a plain
-- note, a sent invoice, a reminder or a payment). A date typed in by hand before this migration is
-- kept as a floor, so no one's history moves backwards.
--
-- Demo seeding sets app.seeding, so its inserts don't log as "just now"; the seed is followed by a
-- backfill that dates every event from the records themselves.
--
-- Additive only: no column is dropped and no existing data is rewritten. Existing records are
-- backfilled into events.

begin;

-- ---------------------------------------------------------------------------
-- 0. Helpers
-- ---------------------------------------------------------------------------

-- True while the demo seed (or a backfill) is writing: the logging triggers stand aside
create or replace function public.events_paused()
returns boolean
language sql
stable
set search_path = ''
as $$
    select coalesce(current_setting('app.seeding', true), '') = 'on';
$$;

-- When something dated by day happened: now if it's today (or later), else midday UTC that day, so
-- the day reads the same in every time zone the app is used in
create or replace function public.event_time(p_day date)
returns timestamptz
language sql
stable
set search_path = ''
as $$
    select case
        when p_day is null or p_day >= current_date then now()
        else (p_day + time '12:00') at time zone 'UTC'
    end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Notes
-- ---------------------------------------------------------------------------
create table if not exists public.notes (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
    client_id uuid references public.clients(id) on delete cascade,
    project_id uuid references public.projects(id) on delete cascade,
    kind text not null default 'note',
    body text not null,
    happened_on date not null default current_date,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint notes_kind_check check (kind in ('call', 'email', 'meeting', 'decision', 'note')),
    constraint notes_body_check check (char_length(btrim(body)) between 1 and 2000),
    constraint notes_subject_check check (client_id is not null or project_id is not null)
);

create index if not exists notes_client_idx on public.notes (client_id, happened_on desc) where client_id is not null;
create index if not exists notes_project_idx on public.notes (project_id, happened_on desc) where project_id is not null;
create index if not exists notes_user_idx on public.notes (user_id);

alter table public.notes enable row level security;

drop policy if exists notes_select_own on public.notes;
create policy notes_select_own on public.notes
    for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists notes_insert_own on public.notes;
create policy notes_insert_own on public.notes
    for insert to authenticated with check (
        user_id = (select auth.uid())
        and (client_id is null or exists (select 1 from public.clients c where c.id = client_id and c.user_id = (select auth.uid())))
        and (project_id is null or exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid())))
    );

drop policy if exists notes_update_own on public.notes;
create policy notes_update_own on public.notes
    for update to authenticated
    using (user_id = (select auth.uid()))
    with check (
        user_id = (select auth.uid())
        and (client_id is null or exists (select 1 from public.clients c where c.id = client_id and c.user_id = (select auth.uid())))
        and (project_id is null or exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid())))
    );

drop policy if exists notes_delete_own on public.notes;
create policy notes_delete_own on public.notes
    for delete to authenticated using (user_id = (select auth.uid()));

-- A project's note belongs to the project's client too; one naming another client is refused
create or replace function public.notes_fill_client()
returns trigger
language plpgsql
set search_path = public
as $$
declare
    v_client uuid;
begin
    new.body := btrim(new.body);
    if tg_op = 'UPDATE' then
        new.updated_at := now();
    end if;
    if new.project_id is not null then
        select client_id into v_client from projects where id = new.project_id;
        if new.client_id is null then
            new.client_id := v_client;
        elsif v_client is not null and v_client <> new.client_id then
            raise exception 'That project belongs to another client' using errcode = '23514';
        end if;
    end if;
    return new;
end;
$$;

drop trigger if exists notes_fill_client_trigger on public.notes;
create trigger notes_fill_client_trigger
    before insert or update on public.notes
    for each row execute function public.notes_fill_client();

-- ---------------------------------------------------------------------------
-- 2. Events: links to the note or payment they mirror; a client's events go with the client
-- ---------------------------------------------------------------------------
alter table public.events add column if not exists note_id uuid references public.notes(id) on delete cascade;
alter table public.events add column if not exists payment_id uuid references public.payments(id) on delete cascade;
create index if not exists events_client_occurred_idx on public.events (client_id, occurred_at desc) where client_id is not null;
create unique index if not exists events_one_per_note on public.events (note_id) where note_id is not null;
create unique index if not exists events_one_per_payment on public.events (payment_id) where payment_id is not null;

alter table public.events drop constraint if exists events_client_id_fkey;
alter table public.events add constraint events_client_id_fkey
    foreign key (client_id) references public.clients(id) on delete cascade;

-- ---------------------------------------------------------------------------
-- 3. Last contact, from the contact events
-- ---------------------------------------------------------------------------
-- What was typed in by hand before the log existed; never edited by the app again
alter table public.clients add column if not exists last_contact_manual timestamptz;

create or replace function public.refresh_client_contact(p_client uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    if p_client is null then
        return;
    end if;
    update clients c
    set last_contact = (
        select nullif(greatest(
            coalesce(c.last_contact_manual, '-infinity'::timestamptz),
            coalesce(max(e.occurred_at), '-infinity'::timestamptz)
        ), '-infinity'::timestamptz)
        from events e
        where e.client_id = p_client
          and (
              e.kind in ('invoice.sent', 'invoice.reminded', 'payment.received')
              or (e.kind = 'note.logged' and coalesce((e.data->>'contact')::boolean, false))
          )
    )
    where c.id = p_client;
end;
$$;

create or replace function public.events_refresh_contact()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if events_paused() then
        return null;
    end if;
    if tg_op in ('UPDATE', 'DELETE') then
        perform refresh_client_contact(old.client_id);
    end if;
    if tg_op in ('INSERT', 'UPDATE') and (tg_op = 'INSERT' or new.client_id is distinct from old.client_id) then
        perform refresh_client_contact(new.client_id);
    end if;
    return null;
end;
$$;

drop trigger if exists events_refresh_contact_trigger on public.events;
create trigger events_refresh_contact_trigger
    after insert or update or delete on public.events
    for each row execute function public.events_refresh_contact();

-- ---------------------------------------------------------------------------
-- 4. Logging triggers
-- ---------------------------------------------------------------------------

-- New clients
create or replace function public.clients_record_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if events_paused() then
        return null;
    end if;
    insert into events (user_id, kind, client_id, data)
    values (new.user_id, 'client.created', new.id, jsonb_build_object('name', coalesce(nullif(btrim(new.company), ''), new.name)));
    return null;
end;
$$;

drop trigger if exists clients_record_created_trigger on public.clients;
create trigger clients_record_created_trigger
    after insert on public.clients
    for each row execute function public.clients_record_created();

-- New projects (changes to them are logged by projects_record_changes)
create or replace function public.projects_record_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if events_paused() then
        return null;
    end if;
    insert into events (user_id, kind, client_id, project_id, data)
    values (new.user_id, 'project.created', new.client_id, new.id, jsonb_build_object('title', new.title));
    return null;
end;
$$;

drop trigger if exists projects_record_created_trigger on public.projects;
create trigger projects_record_created_trigger
    after insert on public.projects
    for each row execute function public.projects_record_created();

-- Invoices: sent, reminded, revised, voided
create or replace function public.invoices_record_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_base jsonb;
begin
    if events_paused() then
        return null;
    end if;
    v_base := jsonb_build_object('code', new.code, 'total', new.total, 'currency', new.currency);

    if new.status = 'sent' and (tg_op = 'INSERT' or old.status = 'draft') then
        insert into events (user_id, kind, client_id, project_id, invoice_id, data)
        values (new.user_id, 'invoice.sent', new.client_id, new.project_id, new.id, v_base);
    end if;

    if tg_op = 'UPDATE' then
        -- Marked back to draft: it wasn't really sent, so the send comes off the log (and last contact)
        if new.status = 'draft' and old.status = 'sent' then
            delete from events where invoice_id = new.id and kind = 'invoice.sent';
        end if;
        if new.last_reminded_at is not null and new.last_reminded_at is distinct from old.last_reminded_at then
            insert into events (user_id, kind, client_id, project_id, invoice_id, occurred_at, data)
            values (new.user_id, 'invoice.reminded', new.client_id, new.project_id, new.id, new.last_reminded_at,
                    v_base || jsonb_build_object('reminder', new.reminder_count));
        end if;
        if coalesce(new.revision, 0) > coalesce(old.revision, 0) then
            insert into events (user_id, kind, client_id, project_id, invoice_id, data)
            values (new.user_id, 'invoice.revised', new.client_id, new.project_id, new.id,
                    v_base || jsonb_build_object('revision', new.revision, 'from_total', old.total));
        end if;
        if new.status = 'void' and old.status <> 'void' then
            insert into events (user_id, kind, client_id, project_id, invoice_id, data)
            values (new.user_id, 'invoice.voided', new.client_id, new.project_id, new.id, v_base);
        end if;
    end if;
    return null;
end;
$$;

drop trigger if exists invoices_record_events_trigger on public.invoices;
create trigger invoices_record_events_trigger
    after insert or update of status, last_reminded_at, revision on public.invoices
    for each row execute function public.invoices_record_events();

-- Payments received. A payment taken back off (recorded by mistake) takes its event with it.
create or replace function public.payments_record_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_invoice record;
begin
    if tg_op = 'DELETE' then
        -- The event goes by cascade; last contact is worked out again without it
        select client_id into v_invoice from invoices where id = old.invoice_id;
        delete from events where payment_id = old.id;
        perform refresh_client_contact(v_invoice.client_id);
        return null;
    end if;
    if events_paused() then
        return null;
    end if;
    select id, code, client_id, project_id, currency, status into v_invoice from invoices where id = new.invoice_id;
    insert into events (user_id, kind, client_id, project_id, invoice_id, payment_id, occurred_at, data)
    values (new.user_id, 'payment.received', v_invoice.client_id, v_invoice.project_id, new.invoice_id, new.id, event_time(new.paid_on),
            jsonb_build_object('code', v_invoice.code, 'amount', new.amount, 'currency', v_invoice.currency,
                               'paid_on', new.paid_on, 'settled', v_invoice.status = 'paid'));
    return null;
end;
$$;

-- Triggers fire in name order: this one sorts after payments_sync_invoice_trigger, so "settled"
-- reads the invoice's new status
drop trigger if exists payments_sync_then_log_trigger on public.payments;
create trigger payments_sync_then_log_trigger
    after insert or delete on public.payments
    for each row execute function public.payments_record_events();

-- Tasks finished
create or replace function public.tasks_record_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_project record;
begin
    if events_paused() then
        return null;
    end if;
    if new.status = 'done' and (tg_op = 'INSERT' or old.status is distinct from 'done') then
        select user_id, client_id, title into v_project from projects where id = new.project_id;
        if v_project.user_id is null then
            return null;
        end if;
        insert into events (user_id, kind, client_id, project_id, task_id, occurred_at, data)
        values (v_project.user_id, 'task.completed', v_project.client_id, new.project_id, new.id, event_time(new.completed_date),
                jsonb_build_object('title', new.title, 'project', v_project.title));
    end if;
    return null;
end;
$$;

drop trigger if exists tasks_record_events_trigger on public.tasks;
create trigger tasks_record_events_trigger
    after insert or update of status on public.tasks
    for each row execute function public.tasks_record_events();

-- Milestones reached
create or replace function public.milestones_record_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_project record;
begin
    if events_paused() then
        return null;
    end if;
    if new.reached_on is not null and (tg_op = 'INSERT' or old.reached_on is null) then
        select client_id, title into v_project from projects where id = new.project_id;
        insert into events (user_id, kind, client_id, project_id, occurred_at, data)
        values (new.user_id, 'milestone.reached', v_project.client_id, new.project_id, event_time(new.reached_on),
                jsonb_build_object('milestone_id', new.id, 'title', new.title, 'project', v_project.title));
    end if;
    return null;
end;
$$;

drop trigger if exists milestones_record_events_trigger on public.milestones;
create trigger milestones_record_events_trigger
    after insert or update of reached_on on public.milestones
    for each row execute function public.milestones_record_events();

-- Notes: one event each, kept in step with the note (its date, kind and words)
create or replace function public.notes_record_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_data jsonb;
begin
    if tg_op = 'DELETE' then
        delete from events where note_id = old.id;
        perform refresh_client_contact(old.client_id);
        return null;
    end if;
    if events_paused() then
        return null;
    end if;
    v_data := jsonb_build_object(
        'kind', new.kind,
        'excerpt', left(regexp_replace(new.body, '\s+', ' ', 'g'), 140),
        'contact', new.kind <> 'note'
    );
    if tg_op = 'INSERT' then
        insert into events (user_id, kind, client_id, project_id, note_id, occurred_at, data)
        values (new.user_id, 'note.logged', new.client_id, new.project_id, new.id, event_time(new.happened_on), v_data);
    else
        update events
        set client_id = new.client_id,
            project_id = new.project_id,
            occurred_at = case when new.happened_on = old.happened_on then occurred_at else event_time(new.happened_on) end,
            data = v_data
        where note_id = new.id;
    end if;
    return null;
end;
$$;

drop trigger if exists notes_record_events_trigger on public.notes;
create trigger notes_record_events_trigger
    after insert or update or delete on public.notes
    for each row execute function public.notes_record_events();

-- ---------------------------------------------------------------------------
-- 5. Backfill: every user's history, dated from the records themselves
-- ---------------------------------------------------------------------------
create or replace function public.backfill_user_events(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
    v_was text := coalesce(current_setting('app.seeding', true), '');
    v_client uuid;
begin
    -- Only for yourself, or from the migration / pg_cron (no session user)
    if auth.uid() is not null and auth.uid() <> p_user then
        raise exception 'Not allowed' using errcode = '42501';
    end if;
    perform set_config('app.seeding', 'on', true);

    -- A date typed in by hand stays as the floor for last contact
    update clients set last_contact_manual = last_contact
    where user_id = p_user and last_contact_manual is null and last_contact is not null;

    insert into events (user_id, kind, client_id, occurred_at, data)
    select c.user_id, 'client.created', c.id, c.created_at, jsonb_build_object('name', coalesce(nullif(btrim(c.company), ''), c.name))
    from clients c
    where c.user_id = p_user
      and not exists (select 1 from events e where e.kind = 'client.created' and e.client_id = c.id);

    insert into events (user_id, kind, client_id, project_id, occurred_at, data)
    select p.user_id, 'project.created', p.client_id, p.id, p.created_at, jsonb_build_object('title', p.title)
    from projects p
    where p.user_id = p_user
      and not exists (select 1 from events e where e.kind = 'project.created' and e.project_id = p.id);

    insert into events (user_id, kind, client_id, project_id, invoice_id, occurred_at, data)
    select i.user_id, 'invoice.sent', i.client_id, i.project_id, i.id, i.sent_at,
           jsonb_build_object('code', i.code, 'total', i.total, 'currency', i.currency)
    from invoices i
    where i.user_id = p_user and i.sent_at is not null
      and not exists (select 1 from events e where e.kind = 'invoice.sent' and e.invoice_id = i.id);

    insert into events (user_id, kind, client_id, project_id, invoice_id, occurred_at, data)
    select i.user_id, 'invoice.reminded', i.client_id, i.project_id, i.id, i.last_reminded_at,
           jsonb_build_object('code', i.code, 'total', i.total, 'currency', i.currency, 'reminder', i.reminder_count)
    from invoices i
    where i.user_id = p_user and i.last_reminded_at is not null
      and not exists (select 1 from events e where e.kind = 'invoice.reminded' and e.invoice_id = i.id);

    insert into events (user_id, kind, client_id, project_id, invoice_id, occurred_at, data)
    select i.user_id, 'invoice.voided', i.client_id, i.project_id, i.id, i.updated_at,
           jsonb_build_object('code', i.code, 'total', i.total, 'currency', i.currency)
    from invoices i
    where i.user_id = p_user and i.status = 'void'
      and not exists (select 1 from events e where e.kind = 'invoice.voided' and e.invoice_id = i.id);

    -- A payment recorded on the day it arrived keeps its time; one entered later is dated to its day
    insert into events (user_id, kind, client_id, project_id, invoice_id, payment_id, occurred_at, data)
    select pay.user_id, 'payment.received', i.client_id, i.project_id, i.id, pay.id,
           case when pay.created_at::date = pay.paid_on then pay.created_at else (pay.paid_on + time '12:00') at time zone 'UTC' end,
           jsonb_build_object('code', i.code, 'amount', pay.amount, 'currency', i.currency, 'paid_on', pay.paid_on,
                              'settled', i.status = 'paid' and pay.id = (
                                  select p2.id from payments p2 where p2.invoice_id = i.id order by p2.paid_on desc, p2.created_at desc limit 1
                              ))
    from payments pay
    join invoices i on i.id = pay.invoice_id
    where pay.user_id = p_user
      and not exists (select 1 from events e where e.payment_id = pay.id);

    insert into events (user_id, kind, client_id, project_id, task_id, occurred_at, data)
    select p.user_id, 'task.completed', p.client_id, t.project_id, t.id, (t.completed_date + time '12:00') at time zone 'UTC',
           jsonb_build_object('title', t.title, 'project', p.title)
    from tasks t
    join projects p on p.id = t.project_id
    where p.user_id = p_user and t.status = 'done' and t.completed_date is not null
      and not exists (select 1 from events e where e.kind = 'task.completed' and e.task_id = t.id);

    insert into events (user_id, kind, client_id, project_id, occurred_at, data)
    select m.user_id, 'milestone.reached', p.client_id, m.project_id, (m.reached_on + time '12:00') at time zone 'UTC',
           jsonb_build_object('milestone_id', m.id, 'title', m.title, 'project', p.title)
    from milestones m
    join projects p on p.id = m.project_id
    where m.user_id = p_user and m.reached_on is not null
      and not exists (select 1 from events e where e.kind = 'milestone.reached' and e.data->>'milestone_id' = m.id::text);

    insert into events (user_id, kind, client_id, project_id, note_id, occurred_at, data)
    select n.user_id, 'note.logged', n.client_id, n.project_id, n.id,
           case when n.created_at::date = n.happened_on then n.created_at else (n.happened_on + time '12:00') at time zone 'UTC' end,
           jsonb_build_object('kind', n.kind, 'excerpt', left(regexp_replace(n.body, '\s+', ' ', 'g'), 140), 'contact', n.kind <> 'note')
    from notes n
    where n.user_id = p_user
      and not exists (select 1 from events e where e.note_id = n.id);

    perform set_config('app.seeding', v_was, true);

    for v_client in select id from clients where user_id = p_user loop
        perform refresh_client_contact(v_client);
    end loop;
end;
$$;

do $$
declare
    v_user uuid;
begin
    for v_user in select id from profiles loop
        perform public.backfill_user_events(v_user);
    end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Demo: seed quietly, then date the history from the seeded records
-- ---------------------------------------------------------------------------
do $$
begin
    if not exists (select 1 from pg_proc where proname = 'seed_demo_data' and pronamespace = 'public'::regnamespace) then
        alter function public.seed_demo_workspace() rename to seed_demo_data;
    end if;
end;
$$;

create or replace function public.seed_demo_workspace()
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
    perform set_config('app.seeding', 'on', true);
    perform seed_demo_data();
    perform set_config('app.seeding', '', true);
    perform backfill_user_events(auth.uid());
end;
$$;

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

    perform set_config('app.seeding', 'on', true);
    delete from notes where user_id = v_uid;
    delete from invoices where user_id = v_uid;
    delete from time_entries where user_id = v_uid;
    delete from expenses where user_id = v_uid;
    delete from projects where user_id = v_uid;
    delete from clients where user_id = v_uid;
    perform set_config('app.seeding', '', true);

    perform seed_demo_workspace();
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Grants
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.notes to authenticated;

grant execute on function public.seed_demo_workspace() to authenticated;
grant execute on function public.reset_demo_workspace() to authenticated;
grant execute on function public.seed_demo_data() to authenticated;
revoke execute on function public.seed_demo_data() from public, anon;
revoke execute on function public.seed_demo_workspace() from public, anon;
revoke execute on function public.reset_demo_workspace() from public, anon;

-- The demo seed runs the backfill for its own user; nothing else calls it from the API
revoke all on function public.backfill_user_events(uuid) from public, anon;
grant execute on function public.backfill_user_events(uuid) to authenticated;

revoke all on function public.refresh_client_contact(uuid) from public, anon, authenticated;
revoke execute on function public.events_refresh_contact() from public, anon, authenticated;
revoke execute on function public.clients_record_created() from public, anon, authenticated;
revoke execute on function public.projects_record_created() from public, anon, authenticated;
revoke execute on function public.invoices_record_events() from public, anon, authenticated;
revoke execute on function public.payments_record_events() from public, anon, authenticated;
revoke execute on function public.tasks_record_events() from public, anon, authenticated;
revoke execute on function public.milestones_record_events() from public, anon, authenticated;
revoke execute on function public.notes_record_events() from public, anon, authenticated;
revoke execute on function public.notes_fill_client() from public, anon, authenticated;

commit;
