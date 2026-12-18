import type { TimeEntry } from "@/types";
import type { LineItemValues } from "@/lib/schemas/invoice";

type BillableState = Pick<TimeEntry, "billable" | "invoice_id">;

/** Billable time that isn't on an invoice yet. */
export function isUnbilled(entry: BillableState) {
    return entry.billable !== false && !entry.invoice_id;
}

export function unbilledAmount(entries: Array<BillableState & Pick<TimeEntry, "hours" | "rate">>) {
    return entries.filter(isUnbilled).reduce((sum, entry) => sum + Number(entry.hours) * Number(entry.rate), 0);
}

type RatedProject = { currency?: string | null; hourly_rate?: number | null; billing_type?: string | null };
type RateDefaults = { currency?: string | null; hourly_rate?: number | null };

/**
 * Whether a project bills its time. Hourly projects invoice their hours; on a fixed-fee project the
 * fee covers the work, so logged time measures effort against the estimate and is never "unbilled".
 */
export function billsTime(project: Pick<RatedProject, "billing_type"> | null | undefined) {
    return project?.billing_type === "hourly";
}

/**
 * The hourly rate new time on a project starts at: the project's own rate, or your default rate when
 * it's in the project's currency. A default in another currency is never reused under a new symbol,
 * so a project billed in another currency without a rate of its own returns null and asks for one.
 */
export function defaultTimeRate(project: RatedProject | null | undefined, defaults: RateDefaults | null | undefined): number | null {
    const own = Number(project?.hourly_rate);
    if (Number.isFinite(own) && own > 0) return own;
    const fallback = Number(defaults?.hourly_rate);
    if (!Number.isFinite(fallback) || fallback <= 0) return null;
    const projectCurrency = project?.currency || defaults?.currency || "USD";
    return projectCurrency === (defaults?.currency || "USD") ? fallback : null;
}

/** A day as the client reads it, in the invoice's language: "Dec 10, 2026". */
function lineDate(iso: string, locale: string) {
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));
}

/** One invoice line per entry, oldest first, so the client can see exactly what was billed. */
export function timeEntriesToLineItems(entries: Array<Pick<TimeEntry, "description" | "hours" | "rate" | "entry_date">>, locale = "en"): LineItemValues[] {
    return [...entries]
        .sort((a, b) => (a.entry_date ?? "").localeCompare(b.entry_date ?? ""))
        .map((entry) => ({
            // "Design review (Dec 10, 2026)": the work first, the day it was done after it
            description: entry.entry_date ? `${entry.description || "Time"} (${lineDate(entry.entry_date, locale)})` : entry.description || "Time",
            quantity: Number(entry.hours),
            unit: "hrs" as const,
            unitPrice: Number(entry.rate),
        }));
}
