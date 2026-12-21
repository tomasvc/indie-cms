import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { withTaskProgress } from "@/lib/helpers/projects";
import type { AppEvent } from "@/types";

export type DashboardCoreData = {
    projects: Awaited<ReturnType<typeof fetchProjects>>;
    invoices: Awaited<ReturnType<typeof fetchInvoices>>;
    clients: Awaited<ReturnType<typeof fetchClients>>;
    tasks: Awaited<ReturnType<typeof fetchTasks>>;
    /** Billable time not yet on an invoice. */
    unbilledTime: Awaited<ReturnType<typeof fetchUnbilledTime>>;
    /** Expenses on invoices: they pass through at cost, so they don't count towards a fee. */
    rebilledExpenses: Awaited<ReturnType<typeof fetchRebilledExpenses>>;
    /** The latest things that happened, for Recent activity. */
    events: AppEvent[];
    /** Milestones, for deadlines and for reached ones still to invoice. */
    milestones: Awaited<ReturnType<typeof fetchMilestones>>;
    /** Rebillable expenses not on an invoice yet. */
    unbilledExpenses: Awaited<ReturnType<typeof fetchUnbilledExpenses>>;
};

/** The event kinds Recent activity tells; the project change log's fee and date edits stay on the project. */
const ACTIVITY_KINDS = [
    "payment.received", "invoice.sent", "invoice.reminded", "invoice.voided", "invoice.revised",
    "task.completed", "milestone.reached", "project.status_changed", "note.logged", "project.created", "client.created",
];

async function fetchProjects() {
    const { data, error } = await createClient()
        .from("projects")
        .select("id, title, color, status, priority, progress, value, currency, start_date, due_date, completed_date, written_off, client_id, billing_type, hourly_rate, created_at, updated_at, tasks(count)")
        .order("due_date", { ascending: true });

    if (error) throw error;
    return (data ?? []).map(withTaskProgress);
}

async function fetchInvoices() {
    const { data, error } = await createClient()
        .from("invoices")
        .select("id, user_id, project_id, client_id, code, currency, subtotal, total, tax_amount, amount_paid, status, due_date, issue_date, paid_date, sent_at, last_reminded_at, reminder_count, milestone_id, pdf_url, created_at, updated_at, payments(amount, paid_on)")
        .order("issue_date", { ascending: false });

    if (error) throw error;
    return data ?? [];
}

async function fetchClients() {
    const { data, error } = await createClient()
        .from("clients")
        .select("id, user_id, name, company, email, status, total_billed, last_contact, created_at, updated_at")
        .order("updated_at", { ascending: true });

    if (error) throw error;
    return data ?? [];
}

async function fetchTasks() {
    const { data, error } = await createClient()
        .from("tasks")
        .select("id, project_id, milestone_id, title, description, status, priority, estimated_hours, due_date, completed_date, is_overdue, created_at")
        .order("created_at", { ascending: true });

    if (error) throw error;
    return data ?? [];
}

async function fetchUnbilledTime() {
    const { data, error } = await createClient()
        .from("time_entries")
        .select("id, project_id, hours, rate, entry_date")
        .is("invoice_id", null)
        .or("billable.is.null,billable.eq.true");

    if (error) throw error;
    return data ?? [];
}

async function fetchRebilledExpenses() {
    const { data, error } = await createClient()
        .from("expenses")
        .select("invoice_id, amount")
        .not("invoice_id", "is", null);

    if (error) throw error;
    return (data ?? []).map((row) => ({ invoice_id: row.invoice_id, amount: Number(row.amount) }));
}

async function fetchMilestones() {
    const { data, error } = await createClient()
        .from("milestones")
        .select("id, project_id, title, amount, due_date, reached_on, position, created_at")
        .order("due_date", { ascending: true });

    if (error) throw error;
    return (data ?? []).map((row) => ({ ...row, amount: row.amount === null ? null : Number(row.amount) }));
}

async function fetchUnbilledExpenses() {
    const { data, error } = await createClient()
        .from("expenses")
        .select("id, project_id, amount, currency")
        .eq("rebillable", true)
        .is("invoice_id", null);

    if (error) throw error;
    return (data ?? []).map((row) => ({ ...row, amount: Number(row.amount) }));
}

async function fetchEvents(): Promise<AppEvent[]> {
    const { data, error } = await createClient()
        .from("events")
        .select("id, user_id, occurred_at, kind, client_id, project_id, invoice_id, task_id, data")
        .in("kind", ACTIVITY_KINDS)
        .lte("occurred_at", new Date().toISOString())
        .order("occurred_at", { ascending: false })
        .limit(40);

    if (error) throw error;
    return (data ?? []) as AppEvent[];
}

/** Dev only: the stress fixture named by `?data=` (DashboardFixtureToggle), or null for the real data. */
async function devFixture() {
    if (process.env.NODE_ENV !== "development" || typeof window === "undefined") return null;
    const name = new URLSearchParams(window.location.search).get("data");
    const fixtures = await import("@/lib/mock/dashboard-fixtures");
    return (fixtures.DASHBOARD_FIXTURES as readonly string[]).includes(name ?? "") ? { fixtures, name: name as (typeof fixtures.DASHBOARD_FIXTURES)[number] } : null;
}

async function getDashboardCoreData(): Promise<DashboardCoreData> {
    const fixture = await devFixture();
    if (fixture) return fixture.fixtures.getDashboardFixture(fixture.name);

    if (process.env.NEXT_PUBLIC_USE_MOCK_DASHBOARD === "true") {
        return (await import("@/lib/mock")).getMockDashboardCoreData("mock-user");
    }

    const [projects, invoices, clients, tasks, unbilledTime, rebilledExpenses, events, milestones, unbilledExpenses] = await Promise.all([
        fetchProjects(),
        fetchInvoices(),
        fetchClients(),
        fetchTasks(),
        fetchUnbilledTime(),
        fetchRebilledExpenses(),
        fetchEvents(),
        fetchMilestones(),
        fetchUnbilledExpenses(),
    ]);

    return { projects, invoices, clients, tasks, unbilledTime, rebilledExpenses, events, milestones, unbilledExpenses };
}

export const dashboardQuery = queryOptions({
    queryKey: ["dashboard"],
    queryFn: getDashboardCoreData,
});

/** Records this visit and returns when the previous one started (for "since your last visit"). */
export const dashboardVisitQuery = queryOptions({
    queryKey: ["dashboard-visit"],
    queryFn: async () => {
        const fixture = await devFixture();
        if (fixture) return fixture.fixtures.getDashboardFixtureVisit(fixture.name);
        if (process.env.NEXT_PUBLIC_USE_MOCK_DASHBOARD === "true") return null;
        const { data } = await createClient().rpc("record_dashboard_visit");
        return (data as string | null) ?? null;
    },
});
