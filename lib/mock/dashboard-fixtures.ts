/**
 * Dev-only stress fixtures for the dashboard, chosen with `?data=` (see DashboardFixtureToggle).
 * Each value is something a real account could hold, or the longest the schema accepts:
 * client name/company 120, project title 120, task title 200, milestone title 120, invoice code 10
 * (lib/schemas/*). The database itself has no length check on client names, project or task titles,
 * so an import or the API could exceed these.
 *
 * Dates are relative to today, so the fixtures stay overdue, due-soon and "this month" whenever they run.
 */
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { addDaysISO, todayISO } from "@/lib/money";

export const DASHBOARD_FIXTURES = ["worst", "empty", "one", "huge"] as const;
export type DashboardFixture = (typeof DASHBOARD_FIXTURES)[number];

type Core = DashboardCoreData;
type ClientRow = Core["clients"][number];
type ProjectRow = Core["projects"][number];
type InvoiceRow = Core["invoices"][number];
type TaskRow = Core["tasks"][number];
type MilestoneRow = Core["milestones"][number];
type EventRow = Core["events"][number];

const USER = "00000000-0000-4000-8000-000000000000";
const uid = (prefix: number, n: number) => `00000000-0000-4000-8${String(prefix).padStart(3, "0")}-${String(n).padStart(12, "0")}`;
const day = (offset: number) => addDaysISO(todayISO(), offset);
const at = (offset: number, time = "10:30:00") => `${day(offset)}T${time}.000Z`;

function client(n: number, name: string, company: string | null, extra: Partial<ClientRow> = {}): ClientRow {
    return {
        id: uid(1, n),
        user_id: USER,
        name,
        company,
        email: "bartholomew.fitzgerald@northwind-industries-holdings.example.com",
        status: "active",
        total_billed: 0,
        last_contact: at(-3),
        created_at: at(-400),
        updated_at: at(-3),
        ...extra,
    } as ClientRow;
}

function project(n: number, title: string, clientId: string | null, extra: Partial<ProjectRow> = {}): ProjectRow {
    return {
        id: uid(2, n),
        title,
        color: null,
        status: "active",
        priority: "medium",
        progress: 50,
        value: 12000,
        currency: "USD",
        start_date: day(-60),
        due_date: day(45),
        completed_date: null,
        written_off: 0,
        client_id: clientId,
        billing_type: "fixed",
        hourly_rate: null,
        created_at: at(-60),
        updated_at: at(-2),
        ...extra,
    } as ProjectRow;
}

function invoice(n: number, projectId: string, clientId: string, extra: Partial<InvoiceRow> = {}): InvoiceRow {
    const total = extra.total ?? 1000;
    return {
        id: uid(3, n),
        user_id: USER,
        project_id: projectId,
        client_id: clientId,
        code: String(1000 + n),
        currency: "USD",
        subtotal: total,
        total,
        tax_amount: 0,
        amount_paid: 0,
        status: "sent",
        due_date: day(14),
        issue_date: day(-16),
        paid_date: null,
        sent_at: at(-16),
        last_reminded_at: null,
        reminder_count: 0,
        milestone_id: null,
        pdf_url: null,
        created_at: at(-16),
        updated_at: at(-16),
        payments: [],
        ...extra,
    } as InvoiceRow;
}

/** A fully paid invoice, its one payment dated `paidOffset` days from today. */
function paid(n: number, projectId: string, clientId: string, total: number, currency: string, paidOffset: number, issueOffset = paidOffset - 21): InvoiceRow {
    return invoice(n, projectId, clientId, {
        total,
        currency,
        status: "paid",
        amount_paid: total,
        issue_date: day(issueOffset),
        due_date: day(issueOffset + 30),
        paid_date: day(paidOffset),
        payments: [{ amount: total, paid_on: day(paidOffset) }],
    });
}

function task(n: number, projectId: string, title: string, dueOffset: number | null, extra: Partial<TaskRow> = {}): TaskRow {
    return {
        id: uid(4, n),
        project_id: projectId,
        milestone_id: null,
        title,
        description: null,
        status: "todo",
        priority: "medium",
        estimated_hours: null,
        due_date: dueOffset === null ? null : day(dueOffset),
        completed_date: null,
        is_overdue: dueOffset !== null && dueOffset < 0,
        created_at: at(-90),
        ...extra,
    } as TaskRow;
}

function milestone(n: number, projectId: string, title: string, extra: Partial<MilestoneRow> = {}): MilestoneRow {
    return {
        id: uid(5, n),
        project_id: projectId,
        title,
        amount: null,
        due_date: day(10),
        reached_on: null,
        position: n,
        created_at: at(-60),
        ...extra,
    } as MilestoneRow;
}

function event(n: number, kind: string, offsetDays: number, refs: Partial<EventRow>, data: Record<string, unknown>): EventRow {
    return {
        id: uid(6, n),
        user_id: USER,
        occurred_at: at(offsetDays, "08:15:00"),
        kind,
        client_id: null,
        project_id: null,
        invoice_id: null,
        task_id: null,
        data,
        ...refs,
    } as EventRow;
}

const empty: Core = {
    projects: [],
    invoices: [],
    clients: [],
    tasks: [],
    unbilledTime: [],
    rebilledExpenses: [],
    events: [],
    milestones: [],
    unbilledExpenses: [],
};

// -----------------------------------------------------------------------------
// Worst case: every failure spread across the first rows of each list
// -----------------------------------------------------------------------------

function worst(): Core {
    const clients = [
        // 56 chars, hyphenated contact behind a long legal company name
        client(1, "Aleksandra Wiśniewska-Kowalczyk", "Northwind Industries Holdings International GmbH & Co. KG", { last_contact: at(-94) }),
        client(2, "Jo", null),
        // Whitespace-only company: falls back to the contact
        client(3, "Christopher Alexander Montgomery III", "   "),
        client(4, "王秀英", "深圳市腾飞创新科技有限公司"),
        client(5, "نور الهدى عبد الرحمن", "شركة الرحمن للتصميم والتطوير الرقمي"),
        // German compound, no break opportunity; a lead, and the top earner (dormant-client warning)
        client(6, "Đặng Thị Ngọc Hân", "Rechtsanwaltsgesellschaftsverwaltungsbüro Müller", { status: "lead" }),
        client(7, "Seán O'Brien-Ó Súilleabháin", "O'Brien & Partners <Design> Ltd.", { last_contact: at(-41) }),
        client(8, "María José de la Cruz y Fernández", "🦊 Fox & Hound Studio"),
        client(9, "dana", "a"),
        client(10, "Konstantin Oberhauser-Wettstein", "Oberhauser-Wettstein Architekten AG"),
    ];
    const [c1, c2, c3, c4, c5, c6, c7, c8, c9, c10] = clients.map((c) => c.id);

    const projects = [
        // 120 chars, the schema's limit, and late against its schedule
        project(1, "Website redesign, phase 2 — headless CMS migration, multilingual (DE/FR/IT) rollout & WCAG 2.2 accessibility audit", c1, {
            due_date: day(-38), progress: 100, value: 184750.5, currency: "EUR", color: "oklch(0.968 0.211 109.77)",
        }),
        project(2, "App", c2, { status: "review", progress: null, value: 0 }),
        project(3, "深圳市腾飞电商平台二期开发与跨境支付集成", c4, { progress: 0, currency: "CNY", value: 880000 }),
        project(4, "مشروع إعادة تصميم الموقع الإلكتروني", c5, { progress: 37, currency: "AED" }),
        project(5, "🦊 Brand refresh", c8, { progress: 99 }),
        project(6, "Q", null, { progress: 3 }),
        project(7, "Retainer — monthly support & maintenance (hourly, billed at month end)", c3, {
            billing_type: "hourly", hourly_rate: 9500, currency: "JPY", value: null,
        }),
        project(8, "Neugestaltung des Kundenportals für die Rechtsanwaltsgesellschaftsverwaltung", c6, {
            status: "completed", completed_date: day(-212), value: 184750.5, currency: "EUR",
        }),
        project(9, "Annual report 2026", c7, { status: "completed", completed_date: day(-1), value: 0.1 + 0.2, currency: "GBP" }),
        project(10, "Pitch deck", c10, { progress: 64, currency: "CHF" }),
        project(11, "Onboarding emails", c9, { progress: 12 }),
    ];
    const [p1, p2, p3, p4, p5, p6, p7, p8, , p10, p11] = projects.map((p) => p.id);

    const milestones = [
        // Reached, not invoiced: 120-char title
        milestone(1, p1, "Phase 2 sign-off — content migration, QA across 3 locales and stakeholder training (3 sessions, remote + on-site)", {
            amount: 48500, reached_on: day(-63), due_date: day(-70),
        }),
        milestone(2, p3, "上线", { due_date: day(0) }),
        milestone(3, p4, "Launch", { due_date: day(1) }),
    ];

    const invoices = [
        // Code typed with its own prefix (allowed by the schema), over a year overdue, a big balance
        invoice(1, p1, c1, {
            code: "INV-0042", currency: "EUR", total: 184750.5, issue_date: day(-442), due_date: day(-412), sent_at: at(-442),
        }),
        // Overdue by exactly one day, reminded two days ago (so the action is Record payment)
        invoice(2, p3, c4, {
            code: "2026-00142", currency: "CNY", total: 64800, due_date: day(-1), last_reminded_at: at(-2), reminder_count: 1,
        }),
        // Part-paid by one cent, chased three times
        invoice(3, p10, c3, {
            code: "R-77", currency: "GBP", total: 5000, amount_paid: 0.01, due_date: day(-30), last_reminded_at: at(-30), reminder_count: 3,
            payments: [{ amount: 0.01, paid_on: day(-45) }],
        }),
        // The client was deleted
        invoice(4, p6, uid(1, 999), { code: "X", total: 0.1 + 0.2, due_date: day(-9) }),
        invoice(5, p4, c5, { code: "AE-2026-9", currency: "AED", total: 36725, due_date: day(-3) }),
        // Owed but not overdue, in nine more currencies
        invoice(6, p7, c3, { currency: "JPY", total: 12480000, due_date: day(4) }),
        invoice(7, p5, c8, { currency: "USD", total: 248390.5, due_date: day(6) }),
        invoice(8, p11, c9, { currency: "SEK", total: 87500, due_date: day(12) }),
        invoice(9, p10, c10, { currency: "CHF", total: 9999.95, due_date: day(20) }),
        invoice(10, p5, c8, { currency: "IDR", total: 1284000000, due_date: day(28) }),
        invoice(11, p11, c9, { currency: "BRL", total: 15400, due_date: day(29) }),
        invoice(12, p11, c9, { currency: "INR", total: 1250000, due_date: day(40) }),
        invoice(13, p5, c8, { currency: "AUD", total: 7200, due_date: day(41) }),
        invoice(14, p5, c8, { currency: "CAD", total: 3100, due_date: day(55) }),
        // Received this month, in four currencies
        paid(20, p8, c6, 98000, "EUR", -2),
        paid(21, p5, c8, 41250.75, "USD", -5),
        paid(22, p10, c7, 1, "GBP", 0, 0),
        paid(23, p10, c10, 12000, "CHF", -11),
        // Last month and earlier, for revenue by client (EUR dominant, eight clients)
        paid(24, p8, c6, 120000, "EUR", -40),
        paid(25, p1, c1, 64000, "EUR", -70),
        paid(26, p1, c1, 22000, "EUR", -120),
        paid(27, p4, c5, 9000, "EUR", -150),
        paid(28, p3, c4, 7000, "EUR", -160),
        paid(29, p5, c8, 3000, "EUR", -170),
        paid(30, p11, c9, 1500, "EUR", -180),
        paid(31, p10, c7, 800, "EUR", -190),
        // A deposit paid before its invoice was issued: negative days to pay
        paid(32, p2, c2, 500, "EUR", -200, -180),
        // Voided after a part payment
        invoice(33, p2, c2, { status: "void", total: 900, amount_paid: 300, payments: [{ amount: 300, paid_on: day(-3) }] }),
    ];

    const tasks = [
        // 200 chars, three years overdue
        task(1, p1, "Follow up with legal about the revised data processing agreement (DPA), the updated sub-processor list and the cookie banner copy for all three locales before the go-live date can be confirmed by the client", -1095, { priority: "high" }),
        task(2, p2, "QA", -1),
        task(3, p3, "完成跨境支付接口的联调测试并提交验收报告", -14, { priority: "high" }),
        task(4, p4, "مراجعة النصوص العربية مع العميل", -2),
        task(5, p6, "<b>Fix</b> &amp; ship **today**", -400),
        task(6, p5, "Export logo variants", -7),
        // Upcoming within the fortnight
        task(10, p1, "Benachrichtigungseinstellungen-Übersetzungen prüfen und an das Redaktionsteam der Rechtsabteilung zurückgeben", 0),
        task(11, p2, "J", 0),
        task(12, p3, "提交设计稿", 2),
        task(13, p4, "Stakeholder review", 5),
        task(14, p5, "Final files", 9),
        task(15, p10, "Send", 13),
        task(16, p11, "Write welcome sequence", 14),
        task(17, p11, "Done already", -1, { status: "done", completed_date: day(-1) }),
        task(18, p11, "Done last week", -6, { status: "done", completed_date: day(-6) }),
    ];

    const unbilledTime = Array.from({ length: 107 }, (_, i) => ({
        id: uid(7, i),
        project_id: p7,
        hours: 12,
        rate: 9500,
        entry_date: day(-i),
    })) as Core["unbilledTime"];

    const unbilledExpenses = [
        { id: uid(8, 1), project_id: p1, amount: 1284.37, currency: "EUR" },
        { id: uid(8, 2), project_id: p3, amount: 1, currency: "CNY" },
    ] as Core["unbilledExpenses"];

    const events = [
        event(1, "payment.received", 0, { client_id: c1, invoice_id: uid(3, 1) }, { settled: false, amount: 0.01, currency: "EUR", code: "INV-0042" }),
        event(2, "note.logged", -1, { client_id: c7 }, {
            kind: "call",
            // The trigger keeps 140 characters of the note, newlines collapsed
            excerpt: "Spoke with Seán re: the <Design> invoice — he says accounts payable never got it; resend to ap+invoices@obrien-partners.example.com w/ PO#",
        }),
        event(3, "task.completed", -1, { project_id: p1 }, { title: "Migrate 1,284 legacy blog posts (incl. images, redirects & hreflang tags) to the new headless CMS" }),
        event(4, "project.created", -2, {}, { title: "🦊 Brand refresh" }),
        event(5, "invoice.sent", -3, { client_id: c4, invoice_id: uid(3, 2) }, { code: "2026-00142" }),
        event(6, "client.created", -4, { client_id: c6 }, {}),
        event(7, "milestone.reached", -63, { project_id: p1 }, { title: "Phase 2 sign-off" }),
    ] as Core["events"];

    return {
        projects,
        invoices,
        clients,
        tasks,
        unbilledTime,
        rebilledExpenses: [],
        events,
        milestones,
        unbilledExpenses,
    };
}

// -----------------------------------------------------------------------------
// One: one of everything, every count at exactly 1
// -----------------------------------------------------------------------------

function one(): Core {
    const c = client(1, "Greg Kowalczyk", "Fieldnote");
    const p = project(1, "Website", c.id, { progress: 1 });
    return {
        ...empty,
        clients: [c],
        projects: [p],
        invoices: [
            invoice(1, p.id, c.id, { total: 1, due_date: day(-1) }),
            paid(2, p.id, c.id, 1, "USD", 0, -1),
        ],
        tasks: [task(1, p.id, "Review", -1), task(2, p.id, "Ship", 1)],
        events: [event(1, "invoice.sent", 0, { client_id: c.id, invoice_id: uid(3, 1) }, { code: "1001" })] as Core["events"],
    };
}

// -----------------------------------------------------------------------------
// Huge: a long-running account, 1,000 of each, nothing paginated server-side
// -----------------------------------------------------------------------------

function huge(): Core {
    const N = 1000;
    const clients = Array.from({ length: N }, (_, i) => client(i, `Client ${i + 1}`, `Company ${i + 1} Ltd`, { last_contact: at(-40 - (i % 300)) }));
    const projects = Array.from({ length: N }, (_, i) => project(i, `Project ${i + 1}`, clients[i].id, { progress: i % 101, due_date: day((i % 120) - 60) }));
    const invoices = Array.from({ length: N }, (_, i) =>
        i % 2 === 0
            ? invoice(i, projects[i].id, clients[i].id, { total: 1000 + i, due_date: day((i % 90) - 60) })
            : paid(i, projects[i].id, clients[i].id, 1000 + i, "USD", -(i % 365))
    );
    const tasks = Array.from({ length: N }, (_, i) => task(i, projects[i].id, `Task ${i + 1}`, (i % 40) - 25));
    const events = Array.from({ length: 40 }, (_, i) =>
        event(i, "invoice.sent", -i, { client_id: clients[i].id, invoice_id: invoices[i].id }, { code: String(1000 + i) })
    ) as Core["events"];
    return { ...empty, clients, projects, invoices, tasks, events };
}

export function getDashboardFixture(name: DashboardFixture): Core {
    switch (name) {
        case "worst": return worst();
        case "one": return one();
        case "huge": return huge();
        case "empty": return empty;
    }
}

/** "Since your last visit" needs a previous visit: twelve days ago in the worst case, yesterday for one. */
export function getDashboardFixtureVisit(name: DashboardFixture): string | null {
    if (name === "worst") return at(-12);
    if (name === "one") return at(-1);
    return null;
}
