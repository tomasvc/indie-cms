import type { Invoice, Milestone, Task } from "@/types";

const DAY_MS = 86_400_000;
const daysFrom = (later: string, earlier: string) => Math.round((Date.parse(later.slice(0, 10)) - Date.parse(earlier.slice(0, 10))) / DAY_MS);
const round = (value: number) => Math.round(value * 100) / 100;
const plural = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** A milestone this close is "due soon". */
export const DUE_SOON_DAYS = 7;

/**
 * Where a milestone stands, most settled first. Paid and invoiced come from its invoice, so voiding
 * the invoice puts the milestone back to reached (or its date state) on its own.
 */
export type MilestoneState = "paid" | "invoiced" | "reached" | "overdue" | "due_soon" | "upcoming";

export const MILESTONE_STATE_LABEL: Record<MilestoneState, string> = {
    paid: "Paid",
    invoiced: "Invoiced",
    reached: "Reached",
    overdue: "Overdue",
    due_soon: "Due soon",
    upcoming: "Upcoming",
};

type MilestoneTiming = Pick<Milestone, "due_date" | "reached_on">;
type MilestoneInvoice = Pick<Invoice, "id" | "status"> & { milestone_id?: string | null };

/** The milestone's invoice, if one is live (a void invoice no longer bills it). */
export function milestoneInvoice<T extends MilestoneInvoice>(milestoneId: string, invoices: readonly T[]): T | null {
    return invoices.find((invoice) => invoice.milestone_id === milestoneId && invoice.status !== "void") ?? null;
}

export function milestoneState(milestone: MilestoneTiming, invoice: Pick<Invoice, "status"> | null, today: string): MilestoneState {
    if (invoice?.status === "paid") return "paid";
    if (invoice) return "invoiced";
    if (milestone.reached_on) return "reached";
    if (milestone.due_date) {
        const left = daysFrom(milestone.due_date, today);
        if (left < 0) return "overdue";
        if (left <= DUE_SOON_DAYS) return "due_soon";
    }
    return "upcoming";
}

/** Whether the work for a milestone is behind it: reached, or billed (which implies reached). */
export function isMilestoneDone(state: MilestoneState) {
    return state === "reached" || state === "invoiced" || state === "paid";
}

/** Dated milestones in date order, then undated ones in the order they were added. */
export function sortMilestones<T extends Pick<Milestone, "due_date" | "position" | "created_at">>(milestones: readonly T[]): T[] {
    return [...milestones].sort(
        (a, b) =>
            (a.due_date || "9999").localeCompare(b.due_date || "9999") ||
            a.position - b.position ||
            a.created_at.localeCompare(b.created_at)
    );
}

/** The first milestone, in order, whose work isn't done yet. */
export function nextMilestone<T extends Pick<Milestone, "id" | "due_date" | "reached_on" | "position" | "created_at">>(
    milestones: readonly T[],
    invoices: readonly MilestoneInvoice[],
    today: string
): T | null {
    return sortMilestones(milestones).find((m) => !isMilestoneDone(milestoneState(m, milestoneInvoice(m.id, invoices), today))) ?? null;
}

/**
 * The fee schedule: how much of the fee the milestones carry. `unscheduled` is what's left to place
 * (negative when the milestones add up to more than the fee).
 */
export function feeSchedule(fee: number, milestones: ReadonlyArray<Pick<Milestone, "amount">>) {
    const scheduled = round(milestones.reduce((sum, m) => sum + (Number(m.amount) || 0), 0));
    return { scheduled, unscheduled: round((Number(fee) || 0) - scheduled) };
}

/** Fee still to invoice: the fee, less what's been invoiced against it (before tax) and any write-off. */
export function feeLeftToInvoice(fee: number, invoiced: number, writtenOff = 0) {
    return Math.max(0, round((Number(fee) || 0) - (Number(invoiced) || 0) - (Number(writtenOff) || 0)));
}

type WeightedTask = Pick<Task, "status"> & { estimated_hours?: number | null };

/**
 * The share of the work done, weighted by estimate, as the database works out a project's progress:
 * a task without an estimate weighs the average estimate, so with none every task weighs the same.
 * Null without tasks.
 */
export function weightedDone(tasks: readonly WeightedTask[]): number | null {
    if (tasks.length === 0) return null;
    const estimates = tasks.map((task) => Number(task.estimated_hours) || 0);
    const known = estimates.filter((estimate) => estimate > 0);
    const fallback = known.length ? known.reduce((sum, estimate) => sum + estimate, 0) / known.length : 1;
    let total = 0;
    let done = 0;
    tasks.forEach((task, index) => {
        const weight = estimates[index] > 0 ? estimates[index] : fallback;
        total += weight;
        if (task.status === "done") done += weight;
    });
    return total > 0 ? Math.round((100 * done) / total) : null;
}

// ---------------------------------------------------------------------------
// The schedule verdict, led by the next milestone
// ---------------------------------------------------------------------------

/** Work may trail the calendar by this many points before it reads as behind. */
const SLACK = 10;

export type Verdict = { label: string; tone: "late" | "ok" };

type ScheduleMilestone = Pick<Milestone, "id" | "title" | "due_date" | "reached_on" | "position" | "created_at">;

export type NextMilestonePace = {
    milestone: ScheduleMilestone;
    state: MilestoneState;
    /** Estimate-weighted share of its tasks done; null when it has no tasks. */
    workDone: number | null;
    /** Share of its window (from the milestone before it, or the project start) gone by. */
    timeUsed: number | null;
    openTasks: number;
    taskCount: number;
};

export type ScheduleRead = {
    verdict: Verdict | null;
    /** Share of the project's start-to-due span gone by. */
    timeUsed: number | null;
    next: NextMilestonePace | null;
};

/** Share of the days from `start` to `end` that have gone by, 0–100. */
function shareGoneBy(start: string | null, end: string | null, today: string) {
    if (!start || !end) return null;
    const span = Math.max(1, daysFrom(end, start));
    return Math.min(100, Math.max(0, (daysFrom(today, start) / span) * 100));
}

/**
 * Is the project keeping pace? Milestones lead when there are any: the verdict follows the next
 * milestone, which is at risk when it's overdue or when its work trails its time. Without milestones
 * (or when the next one has no tasks to judge by) the project's work done is compared with its time.
 */
export function readSchedule({ today, start, due, completed, progress, milestones, tasks, invoices }: {
    today: string;
    start: string | null;
    due: string | null;
    completed: boolean;
    /** The project's estimate-weighted progress; null without tasks. */
    progress: number | null;
    milestones: readonly ScheduleMilestone[];
    tasks: ReadonlyArray<Pick<Task, "status" | "milestone_id"> & { estimated_hours?: number | null }>;
    invoices: ReadonlyArray<Pick<Invoice, "id" | "status"> & { milestone_id?: string | null }>;
}): ScheduleRead {
    const timeUsed = shareGoneBy(start, due, today);

    const nextOne = completed ? null : nextMilestone(milestones, invoices, today);
    let next: NextMilestonePace | null = null;
    if (nextOne) {
        const own = tasks.filter((task) => task.milestone_id === nextOne.id);
        // Its window opens at the milestone before it (when dated), else at the project's start
        const ordered = sortMilestones(milestones);
        const before = ordered.slice(0, ordered.findIndex((m) => m.id === nextOne.id)).reverse().find((m) => m.due_date && (!nextOne.due_date || m.due_date <= nextOne.due_date));
        next = {
            milestone: nextOne,
            state: milestoneState(nextOne, milestoneInvoice(nextOne.id, invoices), today),
            workDone: weightedDone(own),
            timeUsed: shareGoneBy(before?.due_date ?? start, nextOne.due_date, today),
            openTasks: own.filter((task) => task.status !== "done").length,
            taskCount: own.length,
        };
    }

    let verdict: Verdict | null;
    if (completed) verdict = { label: "Completed", tone: "ok" };
    else if (due && today > due) verdict = { label: `${plural(daysFrom(today, due))} past due`, tone: "late" };
    else if (next?.state === "overdue") verdict = { label: "Milestone overdue", tone: "late" };
    else if (next && next.workDone !== null && next.timeUsed !== null) {
        verdict = next.workDone >= Math.round(next.timeUsed) - SLACK ? { label: "On track", tone: "ok" } : { label: "At risk", tone: "late" };
    } else if (!due || progress === null || timeUsed === null) verdict = null;
    else verdict = progress >= Math.round(timeUsed) - SLACK ? { label: "On track", tone: "ok" } : { label: "Behind schedule", tone: "late" };

    return { verdict, timeUsed, next };
}

// ---------------------------------------------------------------------------
// Invoicing part of a fixed fee
// ---------------------------------------------------------------------------

export type FeePart =
    | { kind: "milestone"; title: string; amount: number }
    | { kind: "percent"; percent: number }
    | { kind: "amount"; amount: number }
    | { kind: "final" };

/**
 * The invoice line for part of a fee, worded for the client, and a note for you about what it bills.
 * Null when there's nothing to bill.
 */
export function feeInvoiceLine(part: FeePart, { fee, left, currency, locale = "en" }: { fee: number; left: number; currency: string; locale?: string }) {
    const fmt = (value: number) => new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: Number.isInteger(value) ? 0 : 2 }).format(value);
    const ofFee = fee > 0 ? ` of the agreed fee of ${fmt(fee)}` : "";
    let amount: number;
    let description: string;
    let summary: string;
    switch (part.kind) {
        case "milestone":
            amount = part.amount;
            description = part.title;
            summary = `Billing the milestone “${part.title}”.`;
            break;
        case "percent":
            amount = round((fee * part.percent) / 100);
            description = `${part.percent}%${ofFee || " of the fee"}`;
            summary = `Billing ${part.percent}% of the fee.`;
            break;
        case "amount":
            amount = round(part.amount);
            description = `Instalment${ofFee}`;
            summary = `Billing ${fmt(amount)} of the fee.`;
            break;
        case "final":
            amount = round(left);
            description = `Balance${ofFee}`;
            summary = `Billing the rest of the fee: ${fmt(amount)}.`;
            break;
    }
    if (!(amount > 0)) return null;
    return { lineItem: { description, quantity: 1, unit: "flat" as const, unitPrice: amount }, summary };
}
