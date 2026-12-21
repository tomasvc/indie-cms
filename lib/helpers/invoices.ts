import { format } from "date-fns";
import type { Invoice, Payment } from "@/types";

type InvoiceState = Pick<Invoice, "status" | "due_date">;

/** What the ledger helpers read. `payments` is present when the query embeds them. */
type LedgerInvoice = Pick<Invoice, "status"> & {
    total?: number | null;
    amount_paid?: number | null;
    paid_date?: string | null;
    payments?: Array<Pick<Payment, "amount" | "paid_on">> | null;
};

/** New invoices are issued today and due this many days later, unless the client or Settings say otherwise. */
export const DEFAULT_PAYMENT_TERMS_DAYS = 30;

export type InvoiceDisplayStatus = Invoice["status"] | "overdue";

const todayISO = () => format(new Date(), "yyyy-MM-dd");
const round = (value: number) => Math.round(value * 100) / 100;
const finite = (value: unknown) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
};

/**
 * An invoice's reference as people read it: "INV-1042". Codes may already carry the prefix (the form
 * allows "INV-0042"), so it is added only when missing; without a code it is "an invoice".
 */
export function invoiceRef(code: string | null | undefined) {
    const trimmed = code?.trim();
    if (!trimmed) return "an invoice";
    return /^inv-/i.test(trimmed) ? trimmed : `INV-${trimmed}`;
}

/** Sent and paid invoices count as billed; drafts and voided invoices don't. */
export function isBilled(invoice: Pick<Invoice, "status">) {
    return invoice.status === "sent" || invoice.status === "paid";
}

/** Paid in full. Money received on a part-paid invoice counts too: see `amountReceived`. */
export function isRevenue(invoice: Pick<Invoice, "status">) {
    return invoice.status === "paid";
}

/** Sent to the client and not yet paid in full. */
export function isOutstanding(invoice: Pick<Invoice, "status">) {
    return invoice.status === "sent";
}

export function isOverdue(invoice: InvoiceState, today = todayISO()) {
    return isOutstanding(invoice) && !!invoice.due_date && invoice.due_date.slice(0, 10) < today;
}

export function displayStatus(invoice: InvoiceState): InvoiceDisplayStatus {
    return isOverdue(invoice) ? "overdue" : invoice.status;
}

export function invoiceTotal(invoice: { total?: number | null }) {
    return finite(invoice.total);
}

/** The invoice before tax: what counts towards a project's fee. */
export function invoiceNet(invoice: { total?: number | null; tax_amount?: number | null }) {
    return round(invoiceTotal(invoice) - finite(invoice.tax_amount));
}

/**
 * Expenses rebilled on each invoice, by invoice id. They pass through at cost, so they're no part of
 * the fee an invoice bills.
 */
export type PassThrough = Readonly<Record<string, number>>;

/** The part of an invoice that bills the fee: before tax, less any expenses it rebills. */
export function invoiceFeeNet(invoice: { id?: string; total?: number | null; tax_amount?: number | null }, passThrough: PassThrough = {}) {
    const rebilled = invoice.id ? finite(passThrough[invoice.id]) : 0;
    return Math.max(0, round(invoiceNet(invoice) - rebilled));
}

/**
 * Where a fixed fee stands, in the project's currency (invoices in another currency are left out,
 * never converted). `invoiced` is sent or paid, before tax; `drafted` is in drafts not yet sent;
 * `left` is what no sent invoice or write-off covers; `undrafted` is what isn't even drafted yet,
 * so a new invoice for "the rest" never bills a draft's money twice.
 */
export function feeTally(
    project: { value?: number | null; currency?: string | null; written_off?: number | null },
    invoices: ReadonlyArray<Pick<Invoice, "status"> & { id?: string; currency?: string | null; total?: number | null; tax_amount?: number | null }>,
    passThrough: PassThrough = {},
) {
    const currency = project.currency || "USD";
    let invoiced = 0;
    let drafted = 0;
    for (const invoice of invoices) {
        if ((invoice.currency || currency) !== currency) continue;
        if (isBilled(invoice)) invoiced += invoiceFeeNet(invoice, passThrough);
        else if (invoice.status === "draft") drafted += invoiceFeeNet(invoice, passThrough);
    }
    const fee = finite(project.value);
    const left = Math.max(0, round(fee - invoiced - finite(project.written_off)));
    return { fee, invoiced: round(invoiced), drafted: round(drafted), left, undrafted: Math.max(0, round(left - drafted)) };
}

/** Money received against the invoice so far. */
export function amountReceived(invoice: LedgerInvoice) {
    const paid = finite(invoice.amount_paid);
    if (paid > 0) return paid;
    // A row read without amount_paid (or written before the ledger) that's marked paid was paid in full
    return invoice.status === "paid" && invoice.amount_paid == null ? invoiceTotal(invoice) : 0;
}

/** What the client still owes. Nothing is owed on a paid or void invoice. */
export function invoiceBalance(invoice: LedgerInvoice) {
    if (invoice.status === "paid" || invoice.status === "void") return 0;
    return round(Math.max(0, invoiceTotal(invoice) - amountReceived(invoice)));
}

/** Sent, with some money received but not all of it. */
export function isPartPaid(invoice: LedgerInvoice) {
    return invoice.status === "sent" && amountReceived(invoice) > 0;
}

/** Each payment's amount and date. Without embedded payments, a paid invoice was paid in one go on its paid date. */
export function paymentsOf(invoice: LedgerInvoice): Array<{ amount: number; paid_on: string }> {
    if (invoice.payments) {
        return invoice.payments.map((payment) => ({ amount: finite(payment.amount), paid_on: payment.paid_on }));
    }
    const received = amountReceived(invoice);
    return received > 0 && invoice.paid_date ? [{ amount: received, paid_on: invoice.paid_date }] : [];
}

/** Money received between two dates (yyyy-MM-dd, inclusive), dated by each payment rather than by the invoice. */
export function receivedBetween<T extends LedgerInvoice>(invoices: T[], start: string, end: string) {
    return invoices.flatMap((invoice) =>
        invoice.status === "void"
            ? []
            : paymentsOf(invoice)
                  .filter((payment) => payment.paid_on.slice(0, 10) >= start && payment.paid_on.slice(0, 10) <= end)
                  .map((payment) => ({ invoice, ...payment }))
    );
}

/** Days to pay: the client's terms, then the freelancer's, then the default. */
export function paymentTermsDays(client?: { payment_terms_days?: number | null } | null, profile?: { payment_terms_days?: number | null } | null) {
    const terms = client?.payment_terms_days ?? profile?.payment_terms_days;
    return terms != null && Number.isInteger(Number(terms)) && Number(terms) >= 0 ? Number(terms) : DEFAULT_PAYMENT_TERMS_DAYS;
}

export type InvoiceTaxDefaults = { label: string; rate: number; note: string };

/** Fallback wording when the freelancer hasn't written their own reverse-charge statement in Settings. */
export const DEFAULT_REVERSE_CHARGE_NOTE = "Reverse charge: the customer accounts for the tax on this supply.";

/**
 * The tax line a new invoice starts with. A standard client gets the rate from Settings; reverse charge
 * prints the statement at 0%; an exempt client, or no rate in Settings, has no tax.
 */
export function invoiceTaxDefaults(
    client?: { tax_treatment?: string | null } | null,
    profile?: { tax_label?: string | null; tax_rate?: number | null; reverse_charge_note?: string | null } | null
): InvoiceTaxDefaults {
    const label = profile?.tax_label?.trim() || "Tax";
    const rate = finite(profile?.tax_rate);
    const treatment = client?.tax_treatment ?? "standard";
    if (treatment === "reverse_charge") {
        return { label, rate: 0, note: profile?.reverse_charge_note?.trim() || DEFAULT_REVERSE_CHARGE_NOTE };
    }
    if (treatment === "exempt" || rate <= 0) return { label, rate: 0, note: "" };
    return { label, rate, note: "" };
}
