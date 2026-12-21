"use client";

import { useId, useState } from "react";
import Link from "next/link";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { invoiceBalance, isOutstanding, isOverdue, isPartPaid, invoiceRef } from "@/lib/helpers/invoices";
import { todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice } from "@/types";
import { RecordPaymentButton } from "../../invoices/(components)/record-payment-button";
import { CollapsibleRow, PaidLabel, withRecentlyPaid, type RecentlyPaid } from "@/components/recently-paid";
import { FoldToggle, SectionTitle, clientName, money, rowActionClass, rowLinkClass, shortDate, MetaLine } from "@/components/workroom";
import { EmptyState } from "@/components/empty-state";

type UnpaidInvoicesProps = {
    data: DashboardCoreData;
    locale: string;
    recentlyPaid: RecentlyPaid;
    className?: string;
};

/*
 * Phones: client, then "INV-1042 · $2,400", then the due line, with the action beside them.
 * From a section width of 42rem: one line per invoice (at 32rem the codes, dates and amounts left the
 * client no room, even with short names). The list owns the columns and every row
 * adopts them (subgrid), so each column is as wide as its widest value and nothing but the
 * client name can truncate.
 */
const listClass = "divide-y @2xl:grid @2xl:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto] @2xl:gap-x-4";
const passThroughClass = "@2xl:col-span-full @2xl:grid @2xl:grid-cols-subgrid";
const rowClass = "group/row relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-3.5 @2xl:col-span-full @2xl:grid-cols-subgrid @2xl:gap-x-4 @2xl:py-3";

/** The dashboard lists this many; the rest are a link away on Invoices. */
const VISIBLE = 10;

/** Sent, unpaid invoices, oldest due first, each with the same Record payment action as Needs attention. */
export function UnpaidInvoices({ data, locale, recentlyPaid, className }: UnpaidInvoicesProps) {
    const [open, setOpen] = useState(false);
    const listId = useId();
    const today = todayISO();
    const clientById = new Map(data.clients.map((client) => [client.id, client]));
    const belongs = (invoice: Invoice) => isOutstanding(invoice) && !!invoice.due_date;
    const rows = withRecentlyPaid((data.invoices as unknown as Invoice[]).filter(belongs), recentlyPaid, belongs);
    const unpaid = rows.filter((row) => row.phase === "open").map((row) => row.invoice);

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
                    <EmptyState size="compact" art="invoices" title="Nothing unpaid">
                        {data.invoices.some((invoice) => invoice.status !== "draft") ? <>Every invoice you&apos;ve sent has been paid.</> : <>Invoices you send show up here until they&apos;re paid.</>}
                    </EmptyState>
                ) : (
                    <ul className={listClass}>
                        {rows.slice(0, VISIBLE).map(({ invoice, phase }) => {
                            const amount = money(invoiceBalance(invoice), invoice.currency || "USD", locale);
                            const partPaid = isPartPaid(invoice);
                            const due = shortDate(invoice.due_date!, locale, today);
                            const overdue = isOverdue(invoice, today);
                            const client = clientById.get(invoice.client_id);
                            return (
                                <CollapsibleRow key={invoice.id} phase={phase} className={rowClass} passThroughClass={passThroughClass}>
                                    {/* dir="auto": a right-to-left name truncates at its own end, not its start */}
                                    <Link href={`/invoices/${invoice.id}`} dir="auto" className={cn(rowLinkClass, "min-w-0 text-left text-title font-bold", !client && "font-semibold text-muted-foreground")}>
                                        {client ? clientName(client) : "Deleted client"}
                                    </Link>
                                    <MetaLine className="col-start-1 text-meta font-medium text-muted-foreground @2xl:col-start-auto">
                                        <span className="shrink-0 tabular-nums">{invoiceRef(invoice.code)}</span>
                                        <span className="shrink-0 tabular-nums @2xl:hidden">{partPaid ? `${amount} left` : amount}</span>
                                        {partPaid && <span className="hidden shrink-0 @2xl:inline">Part paid</span>}
                                    </MetaLine>
                                    <p className={cn(
                                        "col-start-1 text-meta font-semibold @2xl:col-start-auto @2xl:text-body @2xl:whitespace-nowrap",
                                        phase !== "open" ? "text-primary" : overdue ? "text-wr-late" : "font-medium text-muted-foreground"
                                    )}>
                                        {phase !== "open" ? "Paid" : overdue ? `Overdue since ${due}` : `Due ${due}`}
                                    </p>
                                    <p className="hidden text-right text-title font-bold whitespace-nowrap tabular-nums @2xl:block">{amount}</p>
                                    <div className="col-start-2 row-span-3 row-start-1 @2xl:col-start-auto @2xl:row-span-1 @2xl:row-start-auto">
                                        {phase === "open"
                                            ? <RecordPaymentButton invoice={invoice} locale={locale} onPaid={() => recentlyPaid.markPaid(invoice)} className={rowActionClass} variant="ghost" icon={false} />
                                            : <PaidLabel />}
                                    </div>
                                </CollapsibleRow>
                            );
                        })}
                    </ul>
                )}
                {rows.length > VISIBLE && (
                    <Link href="/invoices" className="flex min-h-11 items-center border-t text-body font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                        See all {new Intl.NumberFormat(locale).format(rows.length)} unpaid invoices
                    </Link>
                )}
            </div>
        </section>
    );
}
