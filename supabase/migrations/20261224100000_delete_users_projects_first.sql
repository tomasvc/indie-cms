-- Deleting a user still failed, with "permission denied for table projects". Supabase deletes the
-- user as its auth role, which has no rights on public tables. The profile's cascade to projects
-- and tasks queues the tasks trigger to run in that outer delete, as that role, and the trigger
-- (not security definer) updates projects. So the profile also clears its projects here, inside
-- this security definer function, where the tasks cascade and its trigger run as the owner.
-- Projects go after the billing rows, which restrict deleting them.

create or replace function public.profiles_delete_billing()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    delete from public.invoices where user_id = old.id;
    delete from public.time_entries where user_id = old.id;
    delete from public.expenses where user_id = old.id;
    delete from public.projects where user_id = old.id;
    return old;
end;
$$;
