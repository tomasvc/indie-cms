import type { Invoice, Milestone } from "@/types";

/** A reminder is due once an overdue invoice has gone this long without one. */
export const CHASE_AFTER_DAYS = 7;
/** Deadlines this far ahead show on the dashboard. */
export const DEADLINE_WINDOW_DAYS = 14;

const DAY_MS = 86_400_000;
const daysFrom = (later: string, earlier: string) => Math.round((Date.parse(later.slice(0, 10)) - Date.parse(earlier.slice(0, 10))) / DAY_MS);

/**
 * Whether an overdue invoice should be chased today: it has never been, or the last reminder is a
 * week old. `lastChased` is the reminder's day (or the day it was sent, when there's been none).
 */
export function chaseState(invoice: Pick<Invoice, "last_reminded_at" | "reminder_count">, today: string) {
    const last = invoice.last_reminded_at?.slice(0, 10) ?? null;
    const sinceLast = last ? daysFrom(today, last) : null;
    return { due: sinceLast === null || sinceLast >= CHASE_AFTER_DAYS, lastChased: last, count: invoice.reminder_count ?? 0 };
}

type AttentionMilestone = Pick<Milestone, "id" | "project_id" | "title" | "amount" | "due_date" | "reached_on">;
type AttentionProject = { id: string; status?: string | null; billing_type?: string | null };

/**
 * Milestones whose work is done but whose slice of the fee isn't on an invoice yet: reached, with an
 * amount, on a fixed-fee project that's still billing. Oldest first.
 */
export function milestonesToInvoice<M extends AttentionMilestone>(
    milestones: readonly M[],
    invoices: ReadonlyArray<Pick<Invoice, "id" | "status"> & { milestone_id?: string | null }>,
    projects: readonly AttentionProject[],
): M[] {
    // A void invoice no longer bills its milestone (as in milestoneInvoice)
    const billed = new Set(invoices.filter((i) => i.status !== "void" && i.milestone_id).map((i) => i.milestone_id));
    const billing = new Set(projects.filter((p) => p.billing_type !== "hourly" && p.status !== "archived").map((p) => p.id));
    return milestones
        .filter((m) => !!m.reached_on && Number(m.amount) > 0 && billing.has(m.project_id) && !billed.has(m.id))
        .sort((a, b) => (a.reached_on ?? "").localeCompare(b.reached_on ?? ""));
}

/**
 * Billable time not on an invoice yet, per hourly project, in the project's currency. Most first.
 * On a fixed fee the fee covers the work, so logged hours there are effort, never money to bill.
 */
export function timeToInvoice(
    entries: ReadonlyArray<{ project_id: string | null; hours: number | string; rate: number | string | null }>,
    projects: ReadonlyArray<{ id: string; currency?: string | null; billing_type?: string | null }>,
) {
    const currencyOf = new Map(projects.filter((p) => p.billing_type === "hourly").map((p) => [p.id, p.currency || "USD"]));
    const byProject = new Map<string, { hours: number; amount: number; currency: string }>();
    for (const entry of entries) {
        const currency = entry.project_id ? currencyOf.get(entry.project_id) : undefined;
        if (!entry.project_id || !currency) continue;
        const current = byProject.get(entry.project_id) ?? { hours: 0, amount: 0, currency };
        current.hours += Number(entry.hours);
        current.amount = Math.round((current.amount + Number(entry.hours) * Number(entry.rate ?? 0)) * 100) / 100;
        byProject.set(entry.project_id, current);
    }
    return [...byProject].filter(([, total]) => total.amount > 0).sort((a, b) => b[1].amount - a[1].amount);
}

/** Rebillable expenses waiting for an invoice, per project, in the project's currency (others are left to the project page). */
export function expensesToRebill(
    expenses: ReadonlyArray<{ project_id: string; amount: number; currency: string }>,
    projects: ReadonlyArray<{ id: string; currency?: string | null; status?: string | null }>,
) {
    const byProject = new Map<string, { amount: number; count: number; currency: string }>();
    const currencyOf = new Map(projects.filter((p) => p.status !== "archived").map((p) => [p.id, p.currency || "USD"]));
    for (const expense of expenses) {
        const currency = currencyOf.get(expense.project_id);
        if (!currency || expense.currency !== currency) continue;
        const current = byProject.get(expense.project_id) ?? { amount: 0, count: 0, currency };
        current.amount = Math.round((current.amount + Number(expense.amount)) * 100) / 100;
        current.count += 1;
        byProject.set(expense.project_id, current);
    }
    return [...byProject].sort((a, b) => b[1].amount - a[1].amount);
}

export type Deadline =
    | { kind: "task"; id: string; title: string; due_date: string; project_id: string }
    | { kind: "milestone"; id: string; title: string; due_date: string; project_id: string };

/**
 * What's due in the next fortnight: open tasks and milestones not yet reached, soonest first.
 * A milestone sorts before the tasks due the same day, since it's what they lead up to.
 */
export function upcomingDeadlines(
    tasks: ReadonlyArray<{ id: string; title: string; due_date?: string | null; project_id: string; status?: string | null }>,
    milestones: ReadonlyArray<{ id: string; title: string; due_date?: string | null; project_id: string; reached_on?: string | null }>,
    today: string,
    projects?: ReadonlyArray<{ id: string; status?: string | null }>,
): Deadline[] {
    const live = projects ? new Set(projects.filter((p) => p.status !== "archived" && p.status !== "completed").map((p) => p.id)) : null;
    const inWindow = (due?: string | null) => {
        if (!due) return false;
        const days = daysFrom(due, today);
        return days >= 0 && days <= DEADLINE_WINDOW_DAYS;
    };
    const items: Deadline[] = [
        ...tasks
            .filter((t) => t.status !== "done" && inWindow(t.due_date))
            .map((t) => ({ kind: "task" as const, id: t.id, title: t.title, due_date: t.due_date!.slice(0, 10), project_id: t.project_id })),
        ...milestones
            .filter((m) => !m.reached_on && inWindow(m.due_date) && (!live || live.has(m.project_id)))
            .map((m) => ({ kind: "milestone" as const, id: m.id, title: m.title, due_date: m.due_date!.slice(0, 10), project_id: m.project_id })),
    ];
    return items.sort((a, b) => a.due_date.localeCompare(b.due_date) || (a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === "milestone" ? -1 : 1));
}
