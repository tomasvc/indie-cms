-- Deleting a user (from the dashboard, or the admin API) failed: the profile's cascade reached
-- time_entries, whose user_id had no ON DELETE rule, and billed time and expenses refuse to be
-- deleted while their invoice exists. Which rows a cascade reaches first is not defined, so the
-- profile now clears its billing rows itself, in the order delete_expired_demo_users() uses:
-- invoices first, which releases the time and expenses billed on them, then those.
-- Project and invoice foreign keys stay ON DELETE RESTRICT, so deleting a project still cannot
-- take its invoices or time with it.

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
    return old;
end;
$$;

revoke execute on function public.profiles_delete_billing() from public, anon, authenticated;

drop trigger if exists profiles_delete_billing_trigger on public.profiles;
create trigger profiles_delete_billing_trigger
    before delete on public.profiles
    for each row execute function public.profiles_delete_billing();

-- Every other table's user_id cascades with the profile; time_entries was the one left out
alter table public.time_entries drop constraint time_entries_user_id_fkey;
alter table public.time_entries
    add constraint time_entries_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;
