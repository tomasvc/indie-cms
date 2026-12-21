-- Both demo deletes cleared time entries before invoices, but billed time can't
-- be deleted while its invoice exists (time_entries_lock_billed), so a seeded
-- demo failed to delete. The profile's delete trigger (profiles_delete_billing)
-- already clears invoices, time, expenses and projects in the right order, so
-- deleting the auth user is enough. These functions are security definer, so
-- that cascade runs as the owner.

create or replace function public.end_demo_session()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_uid uuid := auth.uid();
begin
    -- Checked against auth.users, not only the JWT, so a demo that became a
    -- real account can never delete itself through this.
    if v_uid is null or not exists (
        select 1 from auth.users where id = v_uid and is_anonymous
    ) then
        raise exception 'Only demo sessions can be ended' using errcode = '42501';
    end if;

    delete from auth.users where id = v_uid;
end;
$$;

create or replace function public.delete_expired_demo_users()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
    delete from auth.users
    where is_anonymous
      and created_at < now() - interval '24 hours';
end;
$$;
