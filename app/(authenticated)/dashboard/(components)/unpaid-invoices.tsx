"use client";

import { useId, useState } from "react";
import Link from "next/link";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { invoiceBalance, isOutstanding, isOverdue, isPartPaid } from "@/lib/helpers/invoices";
import { currencyOf, sumByCurrency, todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice } from "@/types";
import { RecordPaymentButton } from "../../invoices/(components)/record-payment-button";
import { CollapsibleRow, PaidLabel, withRecentlyPaid, type RecentlyPaid } from "@/components/recently-paid";
import { FoldToggle, SectionTitle, clientName, money, moneyTotals, rowActionClass, rowLinkClass, shortDate, MetaLine } from "@/components/workroom";
import { EmptyState } from "@/components/empty-state";

type UnpaidInvoicesProps = {
    data: DashboardCoreData;
    locale: string;
    currency: string;
    recentlyPaid: RecentlyPaid;
    className?: string;
};

/*
 * Phones: client, then "INV-1042 · $2,400", then the due line, with the action beside them.
 * From a section width of 32rem: one line per invoice. The list owns the columns and every row
 * adopts them (subgrid), so each column is as wide as its widest value and nothing but the
 * client name can truncate.
 */
const listClass = "divide-y @lg:grid @lg:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto] @lg:gap-x-4";
const passThroughClass = "@lg:col-span-full @lg:grid @lg:grid-cols-subgrid";
const rowClass = "group/row relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-3.5 @lg:col-span-full @lg:grid-cols-subgrid @lg:gap-x-4 @lg:py-3";

/** Sent, unpaid invoices, oldest due first, each with the same Record payment action as Needs attention. */
export function UnpaidInvoices({ data, locale, currency, recentlyPaid, className }: UnpaidInvoicesProps) {
    const [open, setOpen] = useState(false);
    const listId = useId();
    const today = todayISO();
    const clientById = new Map(data.clients.map((client) => [client.id, client]));
    const belongs = (invoice: Invoice) => isOutstanding(invoice) && !!invoice.due_date;
    const rows = withRecentlyPaid((data.invoices as unknown as Invoice[]).filter(belongs), recentlyPaid, belongs);
    const unpaid = rows.filter((row) => row.phase === "open").map((row) => row.invoice);
    // What's still owed: a part-paid invoice counts for its balance
    const total = sumByCurrency(unpaid, invoiceBalance, currencyOf);

    return (
        <section aria-labelledby="unpaid-title" className={cn("@container", className)}>
            <div className="relative flex min-h-11 items-center justify-between gap-3 @4xl/page:mb-1 @4xl/page:min-h-0">
                <SectionTitle id="unpaid-title">Unpaid invoices</SectionTitle>
                <FoldToggle
                    open={open}
                    onToggle={() => setOpen((value) => !value)}
                    controls={listId}
                    label="unpaid invoices"
                    summary={unpaid.length}
                />
            </div>

            <div id={listId} className={cn(!open && "hidden @4xl/page:block")}>
                {rows.length === 0 ? (
                    <EmptyState size="compact" art="invoices" title="Nothing unpaid">Every invoice you&apos;ve sent has been paid.</EmptyState>
                ) : (
                    <ul className={listClass}>
                        {rows.map(({ invoice, phase }) => {
                            const amount = money(invoiceBalance(invoice), invoice.currency || "USD", locale);
                            const partPaid = isPartPaid(invoice);
                            const due = shortDate(invoice.due_date!, locale, today);
                            const overdue = isOverdue(invoice, today);
                            return (
                                <CollapsibleRow key={invoice.id} phase={phase} className={rowClass} passThroughClass={passThroughClass}>
                                    <Link href={`/invoices/${invoice.id}`} className={cn(rowLinkClass, "min-w-0 text-title font-bold")}>
                                        {clientName(clientById.get(invoice.client_id), "Client")}
                                    </Link>
                                    <MetaLine className="col-start-1 text-meta font-medium text-muted-foreground @lg:col-start-auto">
                                        <span className="shrink-0 tabular-nums">INV-{invoice.code}</span>
                                        <span className="shrink-0 tabular-nums @lg:hidden">{partPaid ? `${amount} left` : amount}</span>
                                        {partPaid && <span className="hidden shrink-0 @lg:inline">Part paid</span>}
                                    </MetaLine>
                                    <p className={cn(
                                        "col-start-1 text-meta font-semibold @lg:col-start-auto @lg:text-body @lg:whitespace-nowrap",
                                        phase !== "open" ? "text-primary" : overdue ? "text-wr-late" : "font-medium text-muted-foreground"
                                    )}>
                                        {phase !== "open" ? "Paid" : overdue ? `Overdue since ${due}` : `Due ${due}`}
                                    </p>
                                    <p className="hidden text-right text-title font-bold whitespace-nowrap tabular-nums @lg:block">{amount}</p>
                                    <div className="col-start-2 row-span-3 row-start-1 @lg:col-start-auto @lg:row-span-1 @lg:row-start-auto">
                                        {phase === "open"
                                            ? <RecordPaymentButton invoice={invoice} locale={locale} onPaid={() => recentlyPaid.markPaid(invoice)} className={rowActionClass} variant="ghost" icon={false} />
                                            : <PaidLabel />}
                                    </div>
                                </CollapsibleRow>
                            );
                        })}
                    </ul>
                )}
            </div>
        </section>
    );
}
