-- The forms cap these (lib/schemas: client name and company 120, project title 120, task title 200),
-- but the database didn't, so an import or the API could save longer text than any layout expects.
-- NOT VALID: existing rows aren't checked, so this can't fail on data already there; new writes are.
alter table public.clients
    add constraint clients_name_length check (char_length(name) <= 120) not valid,
    add constraint clients_company_length check (company is null or char_length(company) <= 120) not valid;

alter table public.projects
    add constraint projects_title_length check (char_length(title) <= 120) not valid;

alter table public.tasks
    add constraint tasks_title_length check (char_length(title) <= 200) not valid;
