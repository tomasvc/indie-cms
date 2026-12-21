/**
 * The email that goes with an invoice: sending it, or chasing it. Written in the freelancer's voice,
 * short, and with everything the client needs to pay: the amount, the date, the link and how to pay.
 * Opened in the user's own email app, so it can be edited before it goes.
 */

export type InvoiceEmailMode = "send" | "chase";

export type InvoiceEmailInput = {
    mode: InvoiceEmailMode;
    invoice: {
        code: string;
        currency: string;
        total: number;
        /** What's still owed; for a chase this is the figure that matters. */
        balance: number;
        received: number;
        due_date?: string | null;
    };
    client: { name?: string | null; company?: string | null } | null;
    sender: { full_name?: string | null; company_name?: string | null; payment_details?: string | null } | null;
    project?: string | null;
    /** A read-only view link, when sharing is on. */
    link?: string | null;
    locale?: string;
    today: string;
};

const formatAmount = (amount: number, currency: string, locale: string) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: currency || "USD" }).format(amount);

const formatDay = (iso: string, locale: string) =>
    new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

/** "Hi Maya," from "Maya Lindqvist"; "Hi there," when there's no name to use. */
function greeting(name?: string | null) {
    const first = name?.trim().split(/\s+/)[0];
    return `Hi ${first || "there"},`;
}

export function composeInvoiceEmail({ mode, invoice, client, sender, project, link, locale = "en", today }: InvoiceEmailInput) {
    const money = (amount: number) => formatAmount(amount, invoice.currency, locale);
    const due = invoice.due_date ? formatDay(invoice.due_date, locale) : null;
    const overdue = !!invoice.due_date && invoice.due_date.slice(0, 10) < today;
    const from = sender?.company_name?.trim() || sender?.full_name?.trim() || "";
    const signOff = sender?.full_name?.trim() || from;
    const howToPay = sender?.payment_details?.trim() ? `How to pay:\n${sender.payment_details.trim()}` : null;
    // invoiceRef's rule (lib/helpers/invoices), inline: this module stays import-free so its tests run under plain Node
    const ref = /^inv-/i.test(invoice.code) ? invoice.code : `INV-${invoice.code}`;

    if (mode === "send") {
        const subject = from ? `Invoice ${ref} from ${from}` : `Invoice ${ref}`;
        const what = project ? ` for ${project}` : "";
        const amountLine = `Here's invoice ${ref}${what}: ${money(invoice.total)}${due ? `, due ${due}` : ""}.`;
        const body = [
            greeting(client?.name),
            amountLine,
            link ? `You can view and download it here:\n${link}` : null,
            howToPay,
            ["Thank you,", signOff].filter(Boolean).join("\n"),
        ]
            .filter(Boolean)
            .join("\n\n");
        return { subject, body };
    }

    const subject = overdue ? `Reminder: invoice ${ref} is overdue` : due ? `Reminder: invoice ${ref} is due ${due}` : `Reminder: invoice ${ref}`;
    const when = due ? (overdue ? `was due on ${due}` : `is due on ${due}`) : "is still open";
    // Part paid: lead with what's still owed, so the figure isn't read as the invoice's total
    const reminder =
        invoice.received > 0
            ? `A quick reminder that ${money(invoice.balance)} is still owed on invoice ${ref}${due ? `, which ${when}` : ""}. Thank you for the ${money(invoice.received)} already paid.`
            : `A quick reminder that invoice ${ref} for ${money(invoice.balance)} ${when}.`;
    const body = [
        greeting(client?.name),
        reminder,
        link ? `You can view it here:\n${link}` : null,
        howToPay,
        "If it's already on its way, thank you, and please ignore this.",
        signOff || null,
    ]
        .filter(Boolean)
        .join("\n\n");
    return { subject, body };
}

/** A mailto: link for the user's email app. Line breaks survive as %0D%0A. */
export function mailtoHref(to: string, subject: string, body: string) {
    const encode = (value: string) => encodeURIComponent(value.replace(/\r?\n/g, "\r\n"));
    // Addresses keep their @ and commas, which some email apps don't decode
    const address = encodeURIComponent(to.trim()).replace(/%40/g, "@").replace(/%2C/gi, ",");
    return `mailto:${address}?subject=${encode(subject)}&body=${encode(body)}`;
}
