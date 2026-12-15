"use client";

import { useId, useState } from "react";
import Link from "next/link";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { isOutstanding, isOverdue } from "@/lib/helpers/invoices";
import { currencyOf, sumByCurrency, todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice } from "@/types";
import { RecordPaymentButton } from "../../invoices/(components)/record-payment-button";
import { CollapsibleRow, PaidLabel, withRecentlyPaid, type RecentlyPaid } from "./recently-paid";
import { FoldToggle, SectionTitle, clientName, money, moneyTotals, rowActionClass, shortDate } from "./workroom";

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
const rowClass = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-3.5 @lg:col-span-full @lg:grid-cols-subgrid @lg:gap-x-4 @lg:py-3";

/** Sent, unpaid invoices, oldest due first, each with the same Record payment action as Needs attention. */
export function UnpaidInvoices({ data, locale, currency, recentlyPaid, className }: UnpaidInvoicesProps) {
    const [open, setOpen] = useState(false);
    const listId = useId();
    const today = todayISO();
    const clientById = new Map(data.clients.map((client) => [client.id, client]));
    const belongs = (invoice: Invoice) => isOutstanding(invoice) && !!invoice.due_date;
    const rows = withRecentlyPaid((data.invoices as unknown as Invoice[]).filter(belongs), recentlyPaid, belongs);
    const unpaid = rows.filter((row) => row.phase === "open").map((row) => row.invoice);
    const total = sumByCurrency(unpaid, (invoice) => Number(invoice.total) || 0, currencyOf);

    return (
        <section aria-labelledby="unpaid-title" className={cn("@container", className)}>
            <div className="flex min-h-11 items-center justify-between gap-3 @4xl/dash:mb-1 @4xl/dash:min-h-0">
                <SectionTitle id="unpaid-title">Unpaid invoices</SectionTitle>
                <FoldToggle
                    open={open}
                    onToggle={() => setOpen((value) => !value)}
                    controls={listId}
                    label="unpaid invoices"
                    summary={unpaid.length > 0 ? moneyTotals(total, locale, currency) : "None"}
                />
            </div>

            <div id={listId} className={cn(!open && "hidden @4xl/dash:block")}>
                {rows.length === 0 ? (
                    <p className="py-4 text-[14px] font-medium text-muted-foreground">Nothing unpaid. Every sent invoice has been paid.</p>
                ) : (
                    <ul className={listClass}>
                        {rows.map(({ invoice, phase }) => {
                            const amount = money(Number(invoice.total), invoice.currency || "USD", locale);
                            const due = shortDate(invoice.due_date!, locale, today);
                            const overdue = isOverdue(invoice, today);
                            return (
                                <CollapsibleRow key={invoice.id} phase={phase} className={rowClass} passThroughClass={passThroughClass}>
                                    <Link
                                        href={`/invoices/${invoice.id}`}
                                        className="relative block min-w-0 rounded-sm text-[15px] font-bold underline-offset-4 after:absolute after:inset-x-0 after:-inset-y-3 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                        <span className="block truncate">{clientName(clientById.get(invoice.client_id), "Client")}</span>
                                    </Link>
                                    <p className="col-start-1 truncate text-[13px] font-medium text-muted-foreground @lg:col-start-auto @lg:overflow-visible @lg:whitespace-nowrap">
                                        <span className="font-mono text-[12px] @lg:text-[13px]">INV-{invoice.code}</span>
                                        <span className="tabular-nums @lg:hidden"> · {amount}</span>
                                    </p>
                                    <p className={cn(
                                        "col-start-1 text-[13px] font-semibold @lg:col-start-auto @lg:text-[14px] @lg:whitespace-nowrap",
                                        phase !== "open" ? "text-primary" : overdue ? "text-wr-late" : "font-medium text-muted-foreground"
                                    )}>
                                        {phase !== "open" ? "Paid" : overdue ? `Overdue · ${due}` : `Due ${due}`}
                                    </p>
                                    <p className="hidden text-right text-[15px] font-bold whitespace-nowrap tabular-nums @lg:block">{amount}</p>
                                    <div className="col-start-2 row-span-3 row-start-1 @lg:col-start-auto @lg:row-span-1 @lg:row-start-auto">
                                        {phase === "open"
                                            ? <RecordPaymentButton invoice={invoice} onPaid={() => recentlyPaid.markPaid(invoice)} className={rowActionClass} icon={false} />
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
