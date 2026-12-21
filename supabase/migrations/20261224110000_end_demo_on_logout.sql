-- Logging out of a demo throws away its only key: an anonymous user can never
-- sign in again. Until now that left the user and its data in auth.users until
-- the hourly cleanup reached it 24 hours later. Let the demo delete itself on
-- logout, in the same order as delete_expired_demo_users.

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

    delete from public.time_entries where user_id = v_uid;
    delete from public.invoices where user_id = v_uid;
    delete from auth.users where id = v_uid;
end;
$$;

revoke execute on function public.end_demo_session() from public, anon;
grant execute on function public.end_demo_session() to authenticated;
