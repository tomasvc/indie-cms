import { formatLocalDate, formatMoney } from "@/lib/helpers/format";
import { cn } from "@/lib/utils";
import { invoiceRef } from "@/lib/helpers/invoices";

export type InvoiceDocumentData = {
    code: string;
    currency: string;
    issue_date?: string | null;
    due_date?: string | null;
    paid_date?: string | null;
    subtotal: number;
    discount_type?: "percent" | "flat" | null;
    discount_value?: number | null;
    discount_amount?: number | null;
    tax_label?: string | null;
    tax_rate?: number | null;
    tax_amount?: number | null;
    tax_note?: string | null;
    total: number;
    /** A void invoice keeps its figures but no longer asks to be paid. */
    status?: string | null;
    /** Received so far; a part-paid invoice shows what's left. */
    amount_paid?: number | null;
    /** Set when the invoice was changed after it was sent. */
    revised_at?: string | null;
    notes?: string | null;
    items: Array<{ description?: string | null; quantity: number; unit?: string | null; unit_price: number; total: number }>;
    from: {
        full_name?: string | null;
        company_name?: string | null;
        address?: string | null;
        tax_id?: string | null;
        email?: string | null;
        /** How to pay, from Settings. Shown until the invoice is paid. */
        payment_details?: string | null;
    };
    to: { name?: string | null; company?: string | null; email?: string | null; address?: string | null; country?: string | null; vat_number?: string | null } | null;
    project?: string | null;
};

export type InvoiceStamp = { label: string; tone: "late" | "ok" | "muted" };

const STAMP_TONE: Record<InvoiceStamp["tone"], string> = {
    late: "text-wr-late",
    ok: "text-primary",
    muted: "text-muted-foreground",
};

/**
 * The invoice as the client sees it. Used by the invoices page, the owner's print page and the
 * public share link, so what you print is exactly what they open. The status stamp is for the
 * owner only and never prints.
 */
export function InvoiceDocument({ invoice, locale, stamp, heading: Heading = "h2", className }: {
    invoice: InvoiceDocumentData;
    locale: string;
    stamp?: InvoiceStamp;
    /** `h1` where the invoice is the whole page; `h2` beside the invoice list. */
    heading?: "h1" | "h2";
    className?: string;
}) {
    const money = (amount: number) => formatMoney(Number(amount), invoice.currency, locale);
    const discount = Number(invoice.discount_amount ?? 0);
    const taxRate = Number(invoice.tax_rate ?? 0);
    const tax = Number(invoice.tax_amount ?? 0);
    const received = Number(invoice.amount_paid ?? 0);
    const paidInFull = !!invoice.paid_date;
    const partPaid = !paidInFull && received > 0;
    const isVoid = invoice.status === "void";
    const balance = Math.max(0, Number(invoice.total) - received);
    const { from, to } = invoice;

    return (
        <article
            aria-label={`Invoice ${invoiceRef(invoice.code)}`}
            className={cn(
                "@container/doc grid gap-7 rounded-panel bg-card px-5 py-6 text-card-foreground @lg/page:px-10 @lg/page:py-9",
                "print:rounded-none print:p-0",
                className
            )}
        >
            <header className="flex items-start justify-between gap-4">
                <div>
                    <Heading className="text-heading leading-tight font-bold tracking-[-0.02em]">Invoice</Heading>
                    <p className="mt-1 text-body font-semibold text-muted-foreground tabular-nums">{invoiceRef(invoice.code)}</p>
                </div>
                {stamp && (
                    <span className={cn("rounded-badge border-[1.5px] border-current px-2.5 py-1.5 text-meta font-extrabold tracking-[0.02em] whitespace-nowrap uppercase print:hidden", STAMP_TONE[stamp.tone])}>
                        {stamp.label}
                    </span>
                )}
            </header>

            <dl className="grid grid-cols-1 gap-x-6 gap-y-5 text-title @md/doc:grid-cols-2 @3xl/doc:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]">
                <Party label="Billed to">
                    {to ? (
                        <>
                            <span className="font-semibold">{to.company || to.name}</span>
                            {to.company && <Line>{to.name}</Line>}
                            {to.email && <Line>{to.email}</Line>}
                            {to.address && <Line className="whitespace-pre-line">{[to.address, to.country].filter(Boolean).join(", ")}</Line>}
                            {to.vat_number && <Line>VAT: {to.vat_number}</Line>}
                        </>
                    ) : (
                        <Line>No client</Line>
                    )}
                </Party>
                <Party label="From">
                    <span className="font-semibold">{from.company_name || from.full_name}</span>
                    {from.company_name && from.full_name && <Line>{from.full_name}</Line>}
                    {from.address && <Line className="whitespace-pre-line">{from.address}</Line>}
                    {from.email && <Line>{from.email}</Line>}
                    {from.tax_id && <Line>Tax ID: {from.tax_id}</Line>}
                </Party>
                <Party label="Issued">
                    <span className="font-semibold">{formatLocalDate(invoice.issue_date, locale)}</span>
                    <Line>Due {formatLocalDate(invoice.due_date, locale)}</Line>
                    {invoice.revised_at && <Line>Revised {formatLocalDate(invoice.revised_at, locale)}</Line>}
                    {invoice.paid_date && <Line>Paid {formatLocalDate(invoice.paid_date, locale)}</Line>}
                </Party>
                {invoice.project && (
                    <Party label="Project">
                        <span className="font-semibold">{invoice.project}</span>
                    </Party>
                )}
            </dl>

            <table className="w-full text-body">
                <thead>
                    <tr className="border-b text-left text-meta text-muted-foreground">
                        <th className="pb-2.5 font-semibold">Item</th>
                        <th className="hidden pb-2.5 pl-3 text-right font-semibold @md/doc:table-cell">Qty</th>
                        <th className="hidden pb-2.5 pl-3 text-right font-semibold @md/doc:table-cell">Rate</th>
                        <th className="pb-2.5 pl-3 text-right font-semibold">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    {invoice.items.map((item, index) => {
                        const quantity = `${Number(item.quantity)}${item.unit && item.unit !== "flat" ? ` ${item.unit}` : ""}`;
                        return (
                            <tr key={index} className="border-b align-top">
                                <td className="py-3 pr-3 font-semibold">
                                    {item.description}
                                    {/* Narrow documents drop the Qty and Rate columns; the working moves under the item */}
                                    <span className="block text-meta font-medium text-muted-foreground tabular-nums @md/doc:hidden">
                                        {quantity} × {money(item.unit_price)}
                                    </span>
                                </td>
                                <td className="hidden py-3 pl-3 text-right font-medium whitespace-nowrap tabular-nums @md/doc:table-cell">{quantity}</td>
                                <td className="hidden py-3 pl-3 text-right font-medium whitespace-nowrap tabular-nums @md/doc:table-cell">{money(item.unit_price)}</td>
                                <td className="py-3 pl-3 text-right font-semibold whitespace-nowrap tabular-nums">{money(item.total)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <dl className="ml-auto grid w-auto max-w-full min-w-[min(18rem,100%)] grid-cols-[1fr_auto] gap-y-2 *:[dd]:pl-4 text-body font-medium tabular-nums">
                {(discount > 0 || taxRate > 0) && (
                    <>
                        <dt className="text-muted-foreground">Subtotal</dt>
                        <dd className="text-right">{money(invoice.subtotal)}</dd>
                    </>
                )}
                {discount > 0 && (
                    <>
                        <dt className="text-muted-foreground">
                            Discount{invoice.discount_type === "percent" ? ` (${Number(invoice.discount_value)}%)` : ""}
                        </dt>
                        <dd className="text-right">−{money(discount)}</dd>
                    </>
                )}
                {taxRate > 0 && (
                    <>
                        <dt className="text-muted-foreground">{invoice.tax_label || "Tax"} ({taxRate}%)</dt>
                        <dd className="text-right">{money(tax)}</dd>
                    </>
                )}
                {partPaid ? (
                    <>
                        <dt className="mt-1 border-t pt-3 font-semibold">Total</dt>
                        <dd className="mt-1 border-t pt-3 text-right font-semibold">{money(invoice.total)}</dd>
                        <dt className="text-muted-foreground">Paid to date</dt>
                        <dd className="text-right">−{money(received)}</dd>
                        <dt className="mt-1 border-t pt-3 text-heading font-bold">Balance due</dt>
                        <dd className="mt-1 border-t pt-3 text-right text-heading font-bold">{money(balance)}</dd>
                    </>
                ) : (
                    <>
                        <dt className="mt-1 border-t pt-3 text-heading font-bold">{isVoid ? "Total" : paidInFull ? "Total paid" : "Total due"}</dt>
                        <dd className="mt-1 border-t pt-3 text-right text-heading font-bold">{money(invoice.total)}</dd>
                    </>
                )}
            </dl>

            {invoice.tax_note && <p className="-mt-3 ml-auto max-w-72 text-right text-meta font-medium text-muted-foreground">{invoice.tax_note}</p>}

            {from.payment_details && !paidInFull && !isVoid && (
                <section aria-label="How to pay" className="grid gap-1 border-t pt-5">
                    <h3 className="text-meta font-medium text-muted-foreground">How to pay</h3>
                    <p className="text-body font-semibold whitespace-pre-line">{from.payment_details}</p>
                </section>
            )}

            {invoice.notes && <p className="text-body font-medium whitespace-pre-line text-muted-foreground">{invoice.notes}</p>}
        </article>
    );
}

function Party({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-meta font-medium text-muted-foreground">{label}</dt>
            <dd className="mt-1 flex flex-col break-words">{children}</dd>
        </div>
    );
}

function Line({ children, className }: { children: React.ReactNode; className?: string }) {
    return <span className={cn("text-body font-medium text-muted-foreground", className)}>{children}</span>;
}
