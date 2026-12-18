import { milestoneInvoice, milestoneState, sortMilestones } from "@/lib/helpers/milestones";
import { unbilledAmount } from "@/lib/helpers/time-entries";
import type { Invoice, Milestone, Project, TimeEntry } from "@/types";

export type NextInvoice =
    | { kind: "milestone"; milestone: Milestone; amount: number; href: string }
    | { kind: "time"; amount: number; href: string };

/**
 * The money the work is waiting on: the first milestone reached but not invoiced on a fee, else the
 * hourly time not yet invoiced. Shared by the Overview's next-step strip and the Invoices tab, so both
 * point at the same invoice.
 */
export function nextInvoice(project: Project, milestones: Milestone[], invoices: Invoice[], timeEntries: TimeEntry[], today: string): NextInvoice | null {
    if (project.billing_type === "hourly") {
        const amount = unbilledAmount(timeEntries);
        return amount > 0 ? { kind: "time", amount, href: `/invoices/new?project=${project.id}&time=unbilled` } : null;
    }
    const milestone = sortMilestones(milestones).find((item) =>
        Number(item.amount) > 0 && milestoneState(item, milestoneInvoice(item.id, invoices), today) === "reached");
    return milestone
        ? { kind: "milestone", milestone, amount: Number(milestone.amount), href: `/invoices/new?project=${project.id}&milestone=${milestone.id}` }
        : null;
}

/** The action that bills it, with its amount: "Invoice $3,400", "Invoice €440 of time". */
export function nextInvoiceLabel(next: NextInvoice, m: (amount: number) => string) {
    return next.kind === "time" ? `Invoice ${m(next.amount)} of time` : `Invoice ${m(next.amount)}`;
}

/** One sentence on what is waiting: "Identity design was reached Dec 13 and isn't invoiced yet." */
export function NextInvoiceText({ next, m, date }: { next: NextInvoice; m: (amount: number) => string; date: (iso: string) => string }) {
    return next.kind === "time"
        ? <><span className="font-bold">{m(next.amount)}</span> of time isn&apos;t invoiced yet.</>
        : <><span className="font-bold">{next.milestone.title}</span> was reached{next.milestone.reached_on ? ` ${date(next.milestone.reached_on)}` : ""} and isn&apos;t invoiced yet.</>;
}
