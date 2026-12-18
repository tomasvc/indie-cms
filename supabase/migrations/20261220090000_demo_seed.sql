-- Demo seed (plan Phase 6).
--
-- The demo is how a reviewer meets the product, so it shows every concept with believable data:
--   - an hourly project with time on invoices and time still to invoice;
--   - fixed-fee projects with fee schedules, one milestone reached but not invoiced;
--   - a part-paid invoice, an overdue invoice that was chased, a VAT invoice and a reverse-charge client;
--   - expenses: a cost of your own, one billed back to the client, two waiting to be billed;
--   - notes of every kind, on clients and on projects;
--   - a completed project with part of its fee still to invoice.
--
-- The studio moves to London: a VAT-registered business is what makes VAT and reverse charge
-- meaningful (a UK client is charged VAT; an EU business accounts for it itself; US clients are
-- outside UK VAT, which the app calls "exempt").
--
-- Every record is dated where it happened (created_at included), so the history the backfill builds
-- from them reads as weeks of work rather than one moment. Dates are relative to current_date.
--
-- Replaces seed_demo_data() only: seed_demo_workspace() still pauses logging around it and runs the
-- backfill after, and reset_demo_workspace() is unchanged. No table or column changes.

begin;

create or replace function public.seed_demo_data()
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
    v_uid uuid := auth.uid();
    d date := current_date;
    v_rc_note text := 'Reverse charge: the customer accounts for the VAT on this supply (Article 196, Council Directive 2006/112/EC).';

    -- Clients
    v_helio uuid;
    v_lumen uuid;
    v_fieldnote uuid;
    v_marlowe uuid;
    v_sable uuid;
    v_kin uuid;

    -- Projects
    v_brand uuid;
    v_site uuid;
    v_mobile uuid;
    v_store uuid;
    v_deck uuid;
    v_rebrand uuid;
    v_report uuid;
    v_conference uuid;
    v_packaging uuid;

    -- Milestones
    v_brand_m1 uuid;
    v_brand_m2 uuid;
    v_brand_m3 uuid;
    v_mobile_m1 uuid;
    v_mobile_m2 uuid;
    v_mobile_m3 uuid;

    -- Tasks that others wait on
    v_task uuid;

    -- Invoices
    v_inv uuid;
begin
    if v_uid is null
        or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is not true
    then
        raise exception 'Only demo sessions can be seeded' using errcode = '42501';
    end if;

    if exists (select 1 from clients where user_id = v_uid) then
        return;
    end if;

    -- -----------------------------------------------------------------------
    -- The studio
    -- -----------------------------------------------------------------------
    update profiles set
        full_name = 'Alex Rivera',
        company_name = 'Northwind Studio',
        bio = 'Independent brand and product studio. Identity, websites, and the occasional app.',
        address = '22 Vyner Street, London E2 9DG, United Kingdom',
        hourly_rate = 75,
        currency = 'GBP',
        tax_id = 'GB 123 4567 89',
        tax_label = 'VAT',
        tax_rate = 20,
        reverse_charge_note = v_rc_note,
        payment_terms_days = 14,
        payment_details = 'Bank transfer to Northwind Studio Ltd, sort code 12-34-56, account 12345678. Please quote the invoice number.',
        timezone = 'Europe/London',
        language = 'en',
        is_demo = true,
        onboarding_completed_at = coalesce(onboarding_completed_at, now()),
        notification_preferences = '{"email": true, "invoice_reminders": true}'::jsonb,
        updated_at = now()
    where id = v_uid;

    -- -----------------------------------------------------------------------
    -- Clients. Last contact isn't set: it follows from the invoices, payments and notes below.
    -- -----------------------------------------------------------------------
    insert into clients (user_id, name, status, company, industry, email, country, currency, payment_terms_days, tax_treatment, vat_number, created_at, updated_at) values
        (v_uid, 'Priya Shah', 'active', 'Fieldnote', 'Software', 'priya@fieldnote.example', 'United States', 'USD', 21, 'exempt', null, event_time(d - 240), event_time(d - 240))
        returning id into v_fieldnote;
    insert into clients (user_id, name, status, company, industry, email, country, currency, payment_terms_days, tax_treatment, vat_number, created_at, updated_at) values
        (v_uid, 'Sam Okonkwo', 'archived', 'Sable Archive', 'Culture', 'sam@sable.example', 'United States', 'USD', 30, 'exempt', null, event_time(d - 130), event_time(d - 130))
        returning id into v_sable;
    insert into clients (user_id, name, status, company, industry, email, country, currency, payment_terms_days, tax_treatment, vat_number, created_at, updated_at) values
        (v_uid, 'Jonah Adler', 'active', 'Lumen Health', 'Healthcare', 'jonah@lumenhealth.example', 'United Kingdom', 'GBP', 30, 'standard', 'GB 987 6543 21', event_time(d - 135), event_time(d - 135))
        returning id into v_lumen;
    insert into clients (user_id, name, status, company, industry, email, country, currency, payment_terms_days, tax_treatment, vat_number, created_at, updated_at) values
        (v_uid, 'Maya Chen', 'active', 'Helio Coffee', 'Food & drink', 'maya@heliocoffee.example', 'United States', 'USD', 14, 'exempt', null, event_time(d - 62), event_time(d - 62))
        returning id into v_helio;
    insert into clients (user_id, name, status, company, industry, email, country, currency, payment_terms_days, tax_treatment, vat_number, created_at, updated_at) values
        (v_uid, 'Elena Voss', 'lead', 'Marlowe & Co', 'Publishing', 'elena@marlowe.example', 'Germany', 'EUR', 30, 'reverse_charge', 'DE 123456789', event_time(d - 21), event_time(d - 21))
        returning id into v_marlowe;
    insert into clients (user_id, name, status, company, industry, email, country, currency, payment_terms_days, tax_treatment, vat_number, created_at, updated_at) values
        (v_uid, 'Chris Dalton', 'lead', 'Kin & Co', 'Consulting', 'chris@kinandco.example', 'Canada', 'USD', 14, 'exempt', null, event_time(d - 12), event_time(d - 12))
        returning id into v_kin;

    -- -----------------------------------------------------------------------
    -- Projects. Progress follows from the tasks (weighted by estimate), so it isn't set here.
    -- -----------------------------------------------------------------------
    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, completed_date, created_at, updated_at) values
        (v_uid, v_fieldnote, 'Conference identity', 'Identity system for the annual field conference.', 'archived', 'low', 'Branding', '#7c3aed', 'fixed', 3600, 3200, 'USD', 95, 30, d - 232, d - 176, d - 174, event_time(d - 234), event_time(d - 150))
        returning id into v_conference;

    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, completed_date, created_at, updated_at) values
        (v_uid, v_lumen, 'Clinic packaging', 'Packaging for the at-home test kit: outer box, insert and instructions leaflet.', 'completed', 'high', 'Packaging', '#0369a1', 'fixed', 3100, 2800, 'GBP', 80, 28, d - 128, d - 44, d - 40, event_time(d - 130), event_time(d - 40))
        returning id into v_packaging;

    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, completed_date, created_at, updated_at) values
        (v_uid, v_sable, 'Sable annual report', 'Editorial design for the annual report: 48 pages, print and screen editions.', 'completed', 'medium', 'Print', '#44403c', 'fixed', 4200, 3800, 'USD', 85, 40, d - 118, d - 72, d - 70, event_time(d - 120), event_time(d - 70))
        returning id into v_report;

    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, out_of_scope, created_at, updated_at) values
        (v_uid, v_fieldnote, 'Fieldnote mobile MVP', 'iOS app for the field-research notebook: capture, tag and sync notes from site visits.', 'review', 'high', 'Product', '#7c3aed', 'fixed', 15000, 14000, 'USD', 95, 160, d - 96, d + 9,
         'Offline sync and an Android version: both quoted separately as phase two.', event_time(d - 100), event_time(d - 2))
        returning id into v_mobile;

    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, created_at, updated_at) values
        (v_uid, v_lumen, 'Lumen marketing site', 'Marketing site and content model for the patient portal launch. Billed monthly for the hours worked.', 'active', 'medium', 'Web', '#0369a1', 'hourly', 9600, 9000, 'GBP', 80, 120, d - 74, d + 30, event_time(d - 76), event_time(d - 1))
        returning id into v_site;

    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, created_at, updated_at) values
        (v_uid, v_helio, 'Helio brand refresh', 'A new identity for the retail coffee line, from mark to packaging guidelines.', 'active', 'high', 'Branding', '#0f766e', 'fixed', 8500, 6000, 'USD', 85, 80, d - 56, d + 20, event_time(d - 58), event_time(d - 4))
        returning id into v_brand;

    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, created_at, updated_at) values
        (v_uid, v_helio, 'Helio storefront', 'Online shop for subscriptions and wholesale orders.', 'active', 'medium', 'Web', '#0f766e', 'fixed', 9800, 8000, 'USD', 85, 90, d - 18, d + 50, event_time(d - 21), event_time(d - 4))
        returning id into v_store;

    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, created_at, updated_at) values
        (v_uid, v_marlowe, 'Marlowe rebrand', 'Rebrand for a Hamburg publishing house, starting with a discovery workshop.', 'proposal', 'medium', 'Branding', '#be123c', 'fixed', 6000, 5000, 'EUR', 90, 60, d + 14, d + 90, event_time(d - 20), event_time(d - 10))
        returning id into v_rebrand;

    insert into projects (user_id, client_id, title, description, status, priority, category, color, billing_type, value, budget, currency, hourly_rate, estimated_hours, start_date, due_date, created_at, updated_at) values
        (v_uid, v_kin, 'Series A pitch deck', 'Narrative and slides for the fundraise.', 'proposal', 'low', 'Presentation', '#b45309', 'fixed', 2500, 1800, 'USD', 85, 20, d + 3, d + 30, event_time(d - 11), event_time(d - 3))
        returning id into v_deck;

    -- -----------------------------------------------------------------------
    -- Fee schedules
    -- -----------------------------------------------------------------------
    insert into milestones (user_id, project_id, title, due_date, amount, position, reached_on, created_at, updated_at) values
        (v_uid, v_brand, 'Strategy', d - 28, 2550, 0, d - 27, event_time(d - 58), event_time(d - 27))
        returning id into v_brand_m1;
    insert into milestones (user_id, project_id, title, due_date, amount, position, reached_on, created_at, updated_at) values
        (v_uid, v_brand, 'Identity design', d - 3, 3400, 1, d - 4, event_time(d - 58), event_time(d - 4))
        returning id into v_brand_m2;
    insert into milestones (user_id, project_id, title, due_date, amount, position, created_at, updated_at) values
        (v_uid, v_brand, 'Guidelines and packaging', d + 12, 2550, 2, event_time(d - 58), event_time(d - 58))
        returning id into v_brand_m3;

    insert into milestones (user_id, project_id, title, due_date, amount, position, reached_on, created_at, updated_at) values
        (v_uid, v_mobile, 'Research and prototype', d - 62, 4500, 0, d - 63, event_time(d - 100), event_time(d - 63))
        returning id into v_mobile_m1;
    insert into milestones (user_id, project_id, title, due_date, amount, position, reached_on, created_at, updated_at) values
        (v_uid, v_mobile, 'Beta build', d - 33, 6000, 1, d - 34, event_time(d - 100), event_time(d - 34))
        returning id into v_mobile_m2;
    insert into milestones (user_id, project_id, title, due_date, amount, position, created_at, updated_at) values
        (v_uid, v_mobile, 'App Store release', d + 9, 4500, 2, event_time(d - 100), event_time(d - 100))
        returning id into v_mobile_m3;

    -- -----------------------------------------------------------------------
    -- Tasks
    -- -----------------------------------------------------------------------
    insert into tasks (project_id, assignee_id, milestone_id, priority, title, description, status, due_date, completed_date, estimated_hours, created_at) values
        (v_brand, v_uid, v_brand_m1, 'medium', 'Strategy workshop', 'Half a day with Maya and the roastery team: audience, tone, competitors.', 'done', d - 30, d - 30, 6, event_time(d - 56)),
        (v_brand, v_uid, v_brand_m2, 'high', 'Logo exploration', 'Three routes, presented as boards.', 'done', d - 18, d - 19, 16, event_time(d - 27)),
        (v_brand, v_uid, v_brand_m2, 'high', 'Logo lockups', 'Primary, stacked, and one-colour versions.', 'done', d - 6, d - 6, 8, event_time(d - 27)),
        (v_brand, v_uid, v_brand_m2, 'medium', 'Colour and type system', 'Palette, type scale and the bag colour per roast.', 'done', d - 4, d - 5, 10, event_time(d - 27));
    insert into tasks (project_id, assignee_id, milestone_id, priority, title, description, status, due_date, estimated_hours, created_at) values
        (v_brand, v_uid, v_brand_m3, 'medium', 'Guidelines PDF', 'Usage rules for print and screen.', 'in_progress', d + 6, 12, event_time(d - 27))
        returning id into v_task;
    insert into tasks (project_id, assignee_id, milestone_id, blocked_by, priority, title, description, status, due_date, estimated_hours, created_at) values
        (v_brand, v_uid, v_brand_m3, v_task, 'medium', 'Bag and label templates', 'Print-ready templates for the 250 g and 1 kg bags.', 'todo', d + 11, 10, event_time(d - 27));

    insert into tasks (project_id, assignee_id, milestone_id, priority, title, description, status, due_date, completed_date, estimated_hours, created_at) values
        (v_mobile, v_uid, v_mobile_m1, 'high', 'Field interviews', 'Six researchers, recorded and summarised.', 'done', d - 80, d - 81, 12, event_time(d - 96)),
        (v_mobile, v_uid, v_mobile_m1, 'high', 'Clickable prototype', 'Capture, tag and review flows.', 'done', d - 64, d - 64, 20, event_time(d - 96)),
        (v_mobile, v_uid, v_mobile_m2, 'high', 'Beta build', 'TestFlight build for the research team.', 'done', d - 35, d - 35, 60, event_time(d - 63)),
        (v_mobile, v_uid, v_mobile_m3, 'high', 'Usability test', 'Five sessions with field researchers.', 'done', d - 3, d - 2, 8, event_time(d - 34));
    insert into tasks (project_id, assignee_id, milestone_id, priority, title, description, status, due_date, estimated_hours, created_at) values
        (v_mobile, v_uid, v_mobile_m3, 'high', 'Release build', 'Fixes from the usability test, then the review build.', 'in_progress', d + 7, 24, event_time(d - 34))
        returning id into v_task;
    insert into tasks (project_id, assignee_id, milestone_id, blocked_by, priority, title, description, status, due_date, estimated_hours, created_at) values
        (v_mobile, v_uid, v_mobile_m3, v_task, 'medium', 'App Store screenshots', 'Six frames, taken from the release build.', 'todo', d + 8, 4, event_time(d - 34));

    insert into tasks (project_id, assignee_id, priority, title, description, status, due_date, completed_date, estimated_hours, created_at) values
        (v_site, v_uid, 'high', 'CMS content model', 'Content types for stories, services and clinicians.', 'done', d - 22, d - 24, 10, event_time(d - 70)),
        (v_site, v_uid, 'high', 'Homepage copy', 'Waiting on Jonah for the final headline.', 'todo', d - 2, null, 6, event_time(d - 40)),
        (v_site, v_uid, 'medium', 'Clinician directory', 'Search and filters by specialty and clinic.', 'in_progress', d + 8, null, 14, event_time(d - 20)),
        (v_site, v_uid, 'low', 'Launch checklist', 'Redirects, analytics and the accessibility pass.', 'todo', d + 25, null, 4, event_time(d - 20));

    insert into tasks (project_id, assignee_id, priority, title, description, status, due_date, completed_date, estimated_hours, created_at) values
        (v_store, v_uid, 'medium', 'Audit current checkout', 'Subscription and wholesale paths, as they work today.', 'done', d - 10, d - 10, 4, event_time(d - 18)),
        (v_store, v_uid, 'medium', 'Wholesale price lists', 'Tiered pricing for cafés and grocers.', 'in_progress', d + 9, null, 6, event_time(d - 18)),
        (v_store, v_uid, 'medium', 'Subscription flow', 'Choose a roast, a grind and how often.', 'todo', d + 20, null, 16, event_time(d - 18));

    insert into tasks (project_id, assignee_id, priority, title, description, status, due_date, completed_date, estimated_hours, created_at) values
        (v_packaging, v_uid, 'high', 'Box and insert', 'Dielines from the printer.', 'done', d - 60, d - 62, 14, event_time(d - 128)),
        (v_packaging, v_uid, 'medium', 'Instructions leaflet', 'Step-by-step illustrations.', 'done', d - 45, d - 44, 10, event_time(d - 128)),
        (v_report, v_uid, 'medium', 'Layout and typesetting', null, 'done', d - 80, d - 81, 30, event_time(d - 118)),
        (v_report, v_uid, 'low', 'Print proofs', null, 'done', d - 72, d - 71, 4, event_time(d - 118));

    insert into tasks (project_id, assignee_id, priority, title, description, status, due_date, estimated_hours, created_at) values
        (v_deck, v_uid, 'medium', 'Narrative outline', 'The story in ten slides before any design.', 'todo', d + 10, 6, event_time(d - 3));

    -- -----------------------------------------------------------------------
    -- Invoices, oldest first. Paid ones are inserted as paid and get their payment from the ledger.
    -- -----------------------------------------------------------------------

    -- INV-2391: the archived conference identity, paid in full
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, paid_date, payment_method, discount_type, discount_value, subtotal, tax_amount, total, sent_at, created_at, updated_at) values
        (v_uid, v_conference, v_fieldnote, '2391', 'USD', 'paid', d - 176, d - 155, d - 158, 'bank_transfer', 'flat', 0, 3600, 0, 3600, event_time(d - 176), event_time(d - 176), event_time(d - 158))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Conference identity system', 1, 'flat', 3600, 3600);

    -- INV-2392: the annual report, paid in full
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, paid_date, payment_method, discount_type, discount_value, subtotal, tax_amount, total, sent_at, created_at, updated_at) values
        (v_uid, v_report, v_sable, '2392', 'USD', 'paid', d - 70, d - 40, d - 47, 'bank_transfer', 'flat', 0, 4200, 0, 4200, event_time(d - 70), event_time(d - 70), event_time(d - 47))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Annual report design, 48 pages', 1, 'flat', 4200, 4200);

    -- INV-2393: Fieldnote's first milestone, paid
    insert into invoices (user_id, project_id, client_id, milestone_id, code, currency, status, issue_date, due_date, paid_date, payment_method, discount_type, discount_value, subtotal, tax_amount, total, sent_at, created_at, updated_at) values
        (v_uid, v_mobile, v_fieldnote, v_mobile_m1, '2393', 'USD', 'paid', d - 62, d - 41, d - 44, 'bank_transfer', 'flat', 0, 4500, 0, 4500, event_time(d - 62), event_time(d - 62), event_time(d - 44))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Research and prototype', 1, 'flat', 4500, 4500);

    -- INV-2394: Clinic packaging, with VAT. The final artwork round is still to invoice.
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, paid_date, payment_method, notes, discount_type, discount_value, subtotal, tax_label, tax_rate, tax_amount, total, sent_at, created_at, updated_at) values
        (v_uid, v_packaging, v_lumen, '2394', 'GBP', 'paid', d - 60, d - 30, d - 31, 'bank_transfer', 'PO LH-4471.', 'flat', 0, 2500, 'VAT', 20, 500, 3000, event_time(d - 60), event_time(d - 60), event_time(d - 31))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Packaging design: box, insert and leaflet', 1, 'flat', 2500, 2500);

    -- INV-2395: the marketing site's first month of hours, with VAT
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, paid_date, payment_method, notes, discount_type, discount_value, subtotal, tax_label, tax_rate, tax_amount, total, sent_at, created_at, updated_at) values
        (v_uid, v_site, v_lumen, '2395', 'GBP', 'paid', d - 50, d - 20, d - 22, 'bank_transfer', 'PO LH-4502.', 'flat', 0, 2560, 'VAT', 20, 512, 3072, event_time(d - 50), event_time(d - 50), event_time(d - 22))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Discovery, wireframes and visual design', 32, 'hrs', 80, 2560);
    insert into time_entries (project_id, user_id, invoice_id, description, hours, rate, approved, billable, entry_date, created_at) values
        (v_site, v_uid, v_inv, 'Discovery and sitemap', 8, 80, true, true, d - 70, event_time(d - 70)),
        (v_site, v_uid, v_inv, 'Wireframes', 12, 80, true, true, d - 62, event_time(d - 62)),
        (v_site, v_uid, v_inv, 'Visual design, home and services', 12, 80, true, true, d - 55, event_time(d - 55));

    -- INV-2396: Fieldnote's beta milestone, with the research incentives billed back. Overdue; chased once.
    insert into invoices (user_id, project_id, client_id, milestone_id, code, currency, status, issue_date, due_date, notes, discount_type, discount_value, subtotal, tax_amount, total, sent_at, last_reminded_at, reminder_count, created_at, updated_at) values
        (v_uid, v_mobile, v_fieldnote, v_mobile_m2, '2396', 'USD', 'sent', d - 32, d - 11, 'Beta build milestone, plus the usability-session incentives.', 'flat', 0, 6250, 0, 6250, event_time(d - 32), event_time(d - 9), 1, event_time(d - 32), event_time(d - 9))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Beta build', 1, 'flat', 6000, 6000),
        (v_inv, 1, 'Participant incentives, 5 sessions', 1, 'flat', 250, 250);
    insert into expenses (user_id, project_id, invoice_id, spent_on, description, category, amount, currency, rebillable, created_at, updated_at) values
        (v_uid, v_mobile, v_inv, d - 38, 'Participant incentives, 5 sessions', 'Research', 250, 'USD', true, event_time(d - 38), event_time(d - 32));

    -- INV-2397: Helio's strategy milestone, paid by card
    insert into invoices (user_id, project_id, client_id, milestone_id, code, currency, status, issue_date, due_date, paid_date, payment_method, discount_type, discount_value, subtotal, tax_amount, total, sent_at, created_at, updated_at) values
        (v_uid, v_brand, v_helio, v_brand_m1, '2397', 'USD', 'paid', d - 26, d - 12, d - 13, 'stripe', 'flat', 0, 2550, 0, 2550, event_time(d - 26), event_time(d - 26), event_time(d - 13))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Strategy', 1, 'flat', 2550, 2550);

    -- INV-2398: the marketing site's second month, with VAT. Half paid so far.
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, notes, discount_type, discount_value, subtotal, tax_label, tax_rate, tax_amount, total, sent_at, created_at, updated_at) values
        (v_uid, v_site, v_lumen, '2398', 'GBP', 'sent', d - 19, d + 11, 'PO LH-4502.', 'flat', 0, 2240, 'VAT', 20, 448, 2688, event_time(d - 19), event_time(d - 19), event_time(d - 6))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Design system, page templates and CMS model', 28, 'hrs', 80, 2240);
    insert into time_entries (project_id, user_id, invoice_id, description, hours, rate, approved, billable, entry_date, created_at) values
        (v_site, v_uid, v_inv, 'Design system in code', 10, 80, true, true, d - 40, event_time(d - 40)),
        (v_site, v_uid, v_inv, 'Page templates', 12, 80, true, true, d - 31, event_time(d - 31)),
        (v_site, v_uid, v_inv, 'CMS content model', 6, 80, true, true, d - 24, event_time(d - 24));
    perform record_payment(v_inv, 1344, d - 6, 'bank_transfer', 'First half. The rest follows once their board signs off the launch date.');

    -- INV-2399: Marlowe's first quote, replaced after they chose to start with discovery
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, notes, discount_type, discount_value, subtotal, tax_label, tax_rate, tax_amount, tax_note, total, created_at, updated_at) values
        (v_uid, v_rebrand, v_marlowe, '2399', 'EUR', 'void', d - 14, d + 16, 'Replaced by INV-2401 after the scope changed. Do not pay.', 'flat', 0, 2000, 'VAT', 0, 0, v_rc_note, 2000, event_time(d - 14), event_time(d - 10))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Rebrand, first stage payment', 1, 'flat', 2000, 2000);

    -- INV-2400: the storefront deposit, sent this week
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, notes, discount_type, discount_value, subtotal, tax_amount, total, sent_at, created_at, updated_at) values
        (v_uid, v_store, v_helio, '2400', 'USD', 'sent', d - 4, d + 10, 'Deposit: 30% of the storefront fee.', 'flat', 0, 2940, 0, 2940, event_time(d - 4), event_time(d - 4), event_time(d - 4))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Storefront deposit (30%)', 1, 'flat', 2940, 2940);

    -- INV-2401: the discovery workshop for Marlowe, reverse charge, ready to send once they sign
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, discount_type, discount_value, subtotal, tax_label, tax_rate, tax_amount, tax_note, total, created_at, updated_at) values
        (v_uid, v_rebrand, v_marlowe, '2401', 'EUR', 'draft', d - 1, d + 29, 'flat', 0, 1500, 'VAT', 0, 0, v_rc_note, 1500, event_time(d - 1), event_time(d - 1))
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Discovery workshop, one day in Hamburg', 1, 'flat', 1500, 1500);

    -- INV-2402: the pitch deck deposit, drafted with the proposal
    insert into invoices (user_id, project_id, client_id, code, currency, status, issue_date, due_date, notes, discount_type, discount_value, subtotal, tax_amount, total, created_at, updated_at) values
        (v_uid, v_deck, v_kin, '2402', 'USD', 'draft', d, d + 14, 'Deposit: half the fee, the rest on delivery.', 'flat', 0, 1250, 0, 1250, now(), now())
        returning id into v_inv;
    insert into line_items (invoice_id, position, description, quantity, unit, unit_price, total) values
        (v_inv, 0, 'Pitch deck deposit (50%)', 1, 'flat', 1250, 1250);

    -- -----------------------------------------------------------------------
    -- Time not on an invoice: hours still to bill on the hourly site, effort on the fixed fees
    -- -----------------------------------------------------------------------
    insert into time_entries (project_id, user_id, description, hours, rate, approved, billable, entry_date, created_at) values
        (v_site, v_uid, 'Clinician directory build', 4, 80, true, true, d - 6, event_time(d - 6)),
        (v_site, v_uid, 'Directory filters', 3.5, 80, true, true, d - 3, event_time(d - 3)),
        (v_site, v_uid, 'Review call and fixes', 2, 80, true, true, d - 1, event_time(d - 1)),
        (v_brand, v_uid, 'Identity exploration', 14, 85, true, true, d - 22, event_time(d - 22)),
        (v_brand, v_uid, 'Lockups and colour', 9, 85, true, true, d - 6, event_time(d - 6)),
        (v_brand, v_uid, 'Guidelines layout', 3, 85, true, true, d - 1, event_time(d - 1)),
        (v_mobile, v_uid, 'Usability sessions', 6, 95, true, true, d - 3, event_time(d - 3)),
        (v_mobile, v_uid, 'Release build fixes', 5, 95, true, true, d - 1, event_time(d - 1)),
        (v_store, v_uid, 'Checkout audit', 4, 85, true, true, d - 10, event_time(d - 10)),
        (v_store, v_uid, 'Wholesale flow sketches', 3, 85, true, true, d - 1, event_time(d - 1));

    -- -----------------------------------------------------------------------
    -- Expenses: costs of your own, and two to bill back to Helio
    -- -----------------------------------------------------------------------
    insert into expenses (user_id, project_id, spent_on, description, category, amount, currency, rebillable, created_at, updated_at) values
        (v_uid, v_brand, d - 18, 'Display typeface licence, 3 desktop seats', 'Software', 240, 'USD', false, event_time(d - 18), event_time(d - 18)),
        (v_uid, v_brand, d - 5, 'Packaging print proofs', 'Printing', 165, 'USD', true, event_time(d - 5), event_time(d - 5)),
        (v_uid, v_brand, d - 5, 'Courier for the proofs to the roastery', 'Shipping', 38, 'USD', true, event_time(d - 5), event_time(d - 5)),
        (v_uid, v_mobile, d - 20, 'Test device rental, two weeks', 'Equipment', 120, 'USD', false, event_time(d - 20), event_time(d - 20));

    -- -----------------------------------------------------------------------
    -- Notes: calls, emails, meetings and decisions count as contact; a plain note doesn't
    -- -----------------------------------------------------------------------
    insert into notes (user_id, client_id, project_id, kind, body, happened_on, created_at, updated_at) values
        (v_uid, v_fieldnote, v_mobile, 'decision', 'Agreed with Priya to leave offline sync out of the MVP. It goes into the phase two quote with Android.', d - 34, event_time(d - 34), event_time(d - 34)),
        (v_uid, v_fieldnote, v_mobile, 'call', 'Priya called about INV-2396: their finance team is waiting on a W-8BEN before they can pay. Sent it the same afternoon.', d - 5, event_time(d - 5), event_time(d - 5)),
        (v_uid, v_lumen, null, 'note', 'Invoices go to ap@lumenhealth.example and need a PO number: LH-4471 for packaging, LH-4502 for the site.', d - 60, event_time(d - 60), event_time(d - 60)),
        (v_uid, v_lumen, v_packaging, 'decision', 'Final artwork round (£600) to be invoiced once the printer confirms the revised dielines.', d - 40, event_time(d - 40), event_time(d - 40)),
        (v_uid, v_lumen, v_site, 'email', 'Asked Jonah again for the homepage headline. He''s checking the wording of health claims with their legal team.', d - 2, event_time(d - 2), event_time(d - 2)),
        (v_uid, v_helio, null, 'email', 'Maya asked for a storefront quote alongside the brand work. Sent it with a 30% deposit up front.', d - 24, event_time(d - 24), event_time(d - 24)),
        (v_uid, v_helio, v_brand, 'meeting', 'Presented the three identity routes. Maya chose route B, the hand-drawn mark; wholesale wants a one-colour version for rubber stamps.', d - 4, event_time(d - 4), event_time(d - 4)),
        (v_uid, v_marlowe, v_rebrand, 'call', 'Elena would rather start with a one-day discovery workshop before committing to the full rebrand. Voided the first quote and drafted the workshop invoice.', d - 10, event_time(d - 10), event_time(d - 10)),
        (v_uid, v_kin, null, 'meeting', 'Intro call with Chris. They''re raising a Series A in the spring and want the deck ready before the first investor meetings.', d - 12, event_time(d - 12), event_time(d - 12)),
        (v_uid, v_kin, v_deck, 'email', 'Sent the proposal: two weeks, $2,500, half up front. Chris will confirm after their partners meet.', d - 3, event_time(d - 3), event_time(d - 3));
end;
$$;

revoke execute on function public.seed_demo_data() from public, anon;
grant execute on function public.seed_demo_data() to authenticated;

commit;
