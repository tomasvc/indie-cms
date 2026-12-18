-- The ledger's trigger functions run only as triggers; nobody calls them over the API.
-- (Postgres refuses to run a trigger function called directly, but they shouldn't be exposed.)
revoke execute on function public.payments_sync_invoice() from public, anon, authenticated;
revoke execute on function public.invoices_record_inserted_payment() from public, anon, authenticated;
