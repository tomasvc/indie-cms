import { shortDate } from "@/components/workroom";
import type { InvoiceStamp } from "@/components/invoice-document";
import { displayStatus, isPartPaid } from "@/lib/helpers/invoices";
import { daysBetween } from "@/lib/money";
import type { Invoice } from "@/types";

export type InvoiceState = {
    /** One short line for lists and the action bar: "11 days overdue", "Due in 16 days", "Paid Dec 3". */
    text: string;
    /** The same without when it was last chased, for list rows where the project needs the room. */
    brief: string;
    tone: "late" | "ok" | "muted";
    stamp: InvoiceStamp;
};

export const STATE_TONE_CLASS: Record<InvoiceState["tone"], string> = {
    late: "text-wr-late",
    ok: "text-primary",
    muted: "text-muted-foreground",
};

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** What an invoice is waiting on, in words, from today's point of view. */
export function invoiceState(
    invoice: Pick<Invoice, "status" | "due_date" | "paid_date"> & Partial<Pick<Invoice, "amount_paid" | "total" | "last_reminded_at">>,
    locale: string,
    today: string
): InvoiceState {
    const status = displayStatus(invoice);
    const due = invoice.due_date?.slice(0, 10);
    const partPaid = isPartPaid({ status: invoice.status, total: invoice.total, amount_paid: invoice.amount_paid });
    const reminded = invoice.last_reminded_at ? `, reminded ${shortDate(invoice.last_reminded_at.slice(0, 10), locale, today)}` : "";
    switch (status) {
        case "overdue": {
            const late = `${days(daysBetween(today, due!))} overdue`;
            return {
                text: `${partPaid ? `Part paid, ${late}` : late}${reminded}`,
                brief: partPaid ? `Part paid, ${late}` : late,
                tone: "late",
                stamp: { label: partPaid ? "Part paid" : "Overdue", tone: "late" },
            };
        }
        case "sent": {
            const left = due ? daysBetween(due, today) : null;
            const when = left === null ? "Sent" : left === 0 ? "Due today" : left === 1 ? "Due tomorrow" : `Due in ${days(left)}`;
            const text = partPaid ? `Part paid, ${when.charAt(0).toLowerCase()}${when.slice(1)}` : when;
            return { text: `${text}${reminded}`, brief: text, tone: "muted", stamp: { label: partPaid ? "Part paid" : "Sent", tone: "muted" } };
        }
        case "paid":
            return {
                text: invoice.paid_date ? `Paid ${shortDate(invoice.paid_date, locale, today)}` : "Paid",
                brief: invoice.paid_date ? `Paid ${shortDate(invoice.paid_date, locale, today)}` : "Paid",
                tone: "ok",
                stamp: { label: "Paid", tone: "ok" },
            };
        case "void":
            return { text: "Void", brief: "Void", tone: "muted", stamp: { label: "Void", tone: "muted" } };
        default:
            return { text: "Draft, not sent", brief: "Draft, not sent", tone: "muted", stamp: { label: "Draft", tone: "muted" } };
    }
}
