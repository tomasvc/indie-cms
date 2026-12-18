"use client";

import { useId, useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { MoneyStack, type MoneyLine } from "@/components/money-stack";
import { MetaLine, money } from "@/components/workroom";
import { invoiceBalance, invoiceTotal, isOverdue, receivedBetween } from "@/lib/helpers/invoices";
import { currencyOf, moneyEntries, monthRange, sumByCurrency, type MoneyByCurrency } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice } from "@/types";

const total = (totals: MoneyByCurrency) => Object.values(totals).reduce((sum, amount) => sum + amount, 0);

/**
 * The Invoices page's signature: what is owed, split into one bar by how urgent it is. Overdue is
 * rust, not yet due is green, drafts are muted, and paid this month sits apart. The bar only
 * draws when every open amount is in one currency; amounts in different currencies are never
 * added or compared, so the legend alone carries them.
 */
export function MoneyStrip({ invoices, paidIds, locale, currency, today, className }: {
    invoices: Invoice[];
    /** Paid from this screen a moment ago, in case the refetch hasn't landed yet. */
    paidIds: ReadonlySet<string>;
    locale: string;
    /** The user's own currency, which leads each figure. */
    currency: string;
    today: string;
    className?: string;
}) {
    // An invoice settled from this screen counts as settled today, even before the refetch lands
    const live = invoices.map((invoice): Invoice =>
        paidIds.has(invoice.id) && invoice.status === "sent"
            ? {
                  ...invoice,
                  status: "paid",
                  paid_date: today,
                  amount_paid: invoiceTotal(invoice),
                  payments: [...(invoice.payments ?? []), { id: "pending", user_id: "", invoice_id: invoice.id, amount: invoiceBalance(invoice), paid_on: today, created_at: today }],
              }
            : invoice
    );
    // Owed is what's left on each invoice; a draft counts in full
    const sum = (list: Invoice[]) => sumByCurrency(list, invoiceBalance, (invoice) => currencyOf(invoice));
    const overdue = live.filter((invoice) => isOverdue(invoice, today));
    const notDue = live.filter((invoice) => invoice.status === "sent" && !isOverdue(invoice, today));
    const drafts = live.filter((invoice) => invoice.status === "draft");
    const { start, end } = monthRange(today);
    // Money received this month, dated by each payment, so a deposit counts in the month it arrived
    const receivedThisMonth = receivedBetween(live, start, end);
    const receivedTotals = sumByCurrency(receivedThisMonth, (payment) => payment.amount, (payment) => currencyOf(payment.invoice));

    const overdueTotals = sum(overdue);
    const notDueTotals = sum(notDue);
    const draftTotals = sum(drafts);
    const owedTotals = sum([...overdue, ...notDue]);
    const openCurrencies = new Set([...overdue, ...notDue, ...drafts].map((invoice) => currencyOf(invoice)));
    const segments = [
        { key: "late", value: total(overdueTotals), className: "bg-wr-late" },
        { key: "due", value: total(notDueTotals), className: "bg-primary" },
        { key: "draft", value: total(draftTotals), className: "bg-[#b7cbc3] dark:bg-[#4a645b]" },
    ].filter((segment) => segment.value > 0);
    const showBar = openCurrencies.size === 1 && segments.length > 0;
    const count = (n: number) => `${n} ${n === 1 ? "invoice" : "invoices"}`;
    // One line per currency, the user's own first: amounts in different currencies are never run together
    const figures = (totals: MoneyByCurrency): MoneyLine[] => moneyEntries(totals, currency).map(([code, amount]) => ({ code, text: money(amount, code, locale) }));
    const owed = figures(owedTotals);
    // On narrow screens the breakdown folds behind a one-line summary, so the list starts on the first screen
    const [breakdownOpen, setBreakdownOpen] = useState(false);
    const breakdownId = useId();
    const summary = [
        overdue.length > 0 && { key: "overdue", text: `${overdue.length} overdue`, className: "text-wr-late" },
        notDue.length > 0 && { key: "due", text: `${notDue.length} not due` },
        drafts.length > 0 && { key: "drafts", text: `${drafts.length} in drafts` },
    ].filter((part): part is { key: string; text: string; className?: string } => Boolean(part));

    return (
        <section aria-label="Money on open invoices" className={cn("@container/strip grid gap-4 rounded-panel bg-card px-[18px] py-5 @2xl/page:px-[26px] @2xl/page:py-6", className)}>
            <div className="grid gap-5 @4xl/strip:grid-cols-[auto_minmax(0,1fr)] @4xl/strip:items-start @4xl/strip:gap-10">
                {/* Top-aligned: opening "+ N more currencies" grows the figure downward without moving the bar and legend */}
                <div className="min-w-0 tabular-nums">
                    <p className="text-body font-semibold text-muted-foreground">Owed to you</p>
                    <MoneyStack
                        lines={owed}
                        rolling
                        firstClassName="mt-1 text-page leading-none font-bold tracking-[-0.03em] @4xl/strip:text-hero"
                        restClassName="mt-1 text-lead leading-tight font-semibold tracking-[-0.02em] text-muted-foreground"
                        moreClassName="mt-1.5 text-muted-foreground"
                    />
                </div>
                <div className="grid gap-4">
                    <button
                        type="button"
                        onClick={() => setBreakdownOpen((value) => !value)}
                        aria-expanded={breakdownOpen}
                        aria-controls={breakdownId}
                        className="-my-2 flex min-h-11 items-center justify-between gap-3 rounded-control text-left text-body font-semibold text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none @2xl/strip:hidden"
                    >
                        {summary.length > 0 ? (
                            <MetaLine>{summary.map((part) => <span key={part.key} className={cn("whitespace-nowrap", part.className)}>{part.text}</span>)}</MetaLine>
                        ) : (
                            <span>Received this month</span>
                        )}
                        <span className="flex shrink-0 items-center">
                            <span className="sr-only">{breakdownOpen ? "Hide breakdown" : "Show breakdown"}</span>
                            <ChevronDownIcon className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", breakdownOpen && "rotate-180")} aria-hidden />
                        </span>
                    </button>
                    {showBar && (
                        <div className="flex h-3.5 gap-[3px]" aria-hidden>
                            {segments.map((segment) => (
                                <i
                                    key={segment.key}
                                    className={cn("min-w-1.5 rounded-mark transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", segment.className)}
                                    style={{ flexGrow: segment.value, flexBasis: 0 }}
                                />
                            ))}
                        </div>
                    )}
                    <ul id={breakdownId} className={cn(breakdownOpen ? "grid animate-enter" : "hidden", "grid-cols-1 divide-y @2xl/strip:flex @2xl/strip:flex-wrap @2xl/strip:divide-y-0 @2xl/strip:gap-x-9 @2xl/strip:gap-y-4")}>
                        <Legend swatch={showBar ? (overdue.length ? "bg-wr-late" : "bg-border") : undefined} label="Overdue" figures={overdue.length ? figures(overdueTotals) : []} empty="Nothing" note={overdue.length ? count(overdue.length) : undefined} />
                        {notDue.length > 0 && <Legend swatch={showBar ? "bg-primary" : undefined} label="Not due yet" figures={figures(notDueTotals)} note={count(notDue.length)} />}
                        {drafts.length > 0 && <Legend swatch={showBar ? "bg-[#b7cbc3] dark:bg-[#4a645b]" : undefined} label="In drafts" figures={figures(draftTotals)} note={`${count(drafts.length)}, not sent`} />}
                        <Legend
                            className="@2xl/strip:ml-auto @2xl/strip:border-l @2xl/strip:pl-9"
                            swatch={showBar ? "bg-wr-mint" : undefined}
                            label="Received this month"
                            figures={receivedThisMonth.length ? figures(receivedTotals) : []}
                            empty="Nothing yet"
                            rolling
                        />
                    </ul>
                </div>
            </div>
        </section>
    );
}

/** A labelled figure: on mobile a clean label–figure row; on wide screens a legend column with optional swatch. */
function Legend({ swatch, label, figures, empty, note, rolling, className }: {
    swatch?: string;
    label: string;
    figures: MoneyLine[];
    empty?: string;
    note?: string;
    rolling?: boolean;
    className?: string;
}) {
    return (
        <li className={cn(
            "flex min-w-0 items-baseline justify-between gap-3 py-3 first:pt-0 last:pb-0 @2xl/strip:grid @2xl/strip:content-start @2xl/strip:gap-x-2 @2xl/strip:gap-y-0 @2xl/strip:py-0",
            swatch ? "@2xl/strip:grid-cols-[10px_minmax(0,auto)]" : "@2xl/strip:grid-cols-1",
            className
        )}>
            {swatch && <span className={cn("hidden @2xl/strip:mt-[5px] @2xl/strip:block size-2.5 rounded-mark", swatch)} aria-hidden />}
            <div className={cn("min-w-0", swatch && "@2xl/strip:col-start-2")}>
                <span className="flex items-center gap-2 text-body font-semibold text-muted-foreground @2xl/strip:text-meta">
                    {swatch && <span className={cn("size-2.5 shrink-0 rounded-mark @2xl/strip:hidden", swatch)} aria-hidden />}
                    {label}
                </span>
                {note && <span className="mt-0.5 block text-meta font-medium text-muted-foreground @2xl/strip:hidden">{note}</span>}
            </div>
            <span className={cn("shrink-0 text-right tabular-nums @2xl/strip:mt-0.5 @2xl/strip:text-left", swatch && "@2xl/strip:col-start-2")}>
                {figures.length === 0 ? (
                    <span className="block text-title font-bold text-muted-foreground">{empty}</span>
                ) : (
                    <MoneyStack
                        lines={figures}
                        rolling={rolling}
                        firstClassName="text-title font-bold"
                        restClassName="text-body font-semibold text-muted-foreground"
                        moreClassName="text-muted-foreground"
                    />
                )}
            </span>
            {note && <span className={cn("hidden @2xl/strip:mt-0.5 @2xl/strip:block text-meta font-medium text-muted-foreground", swatch && "@2xl/strip:col-start-2")}>{note}</span>}
        </li>
    );
}
