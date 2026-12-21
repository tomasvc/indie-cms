import { ChevronDownIcon } from "lucide-react";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getTopStatsData } from "@/lib/dashboard/top-stats";
import { rebilledByInvoice } from "@/lib/helpers/expenses";
import { getClientRevenueBreakdown } from "@/lib/dashboard/financials";
import { comparableChange, formatMoney, moneyEntries, todayISO, type MoneyByCurrency } from "@/lib/money";
import { MoneyStack } from "@/components/money-stack";
import { StatementContours } from "./statement-contours";
import { moneyTotals } from "@/components/workroom";
import { cn } from "@/lib/utils";
import type { Invoice, Profile } from "@/types";

type StatementProps = {
    data: DashboardCoreData;
    profile: Profile;
    insightsOpen: boolean;
    onToggleInsights: () => void;
    insightsId: string;
    className?: string;
};

/**
 * The money statement: what clients owe leads, the next 30 days is a part of that balance
 * (not extra income), then this month's payments and the fees, time and expenses still to invoice.
 */
export function Statement({ data, profile, insightsOpen, onToggleInsights, insightsId, className }: StatementProps) {
    const locale = profile.language || "en";
    const currency = profile.currency || "USD";
    const riskCount = getClientRevenueBreakdown(data.clients, data.invoices as unknown as Invoice[]).warnings.length;
    const stats = getTopStatsData(data.projects, data.invoices, todayISO(), rebilledByInvoice(data.rebilledExpenses), { time: data.unbilledTime, expenses: data.unbilledExpenses });

    const owed = moneyEntries(stats.outstanding, currency);
    const hasOwed = stats.invoicesSent > 0;
    // A long list of codes says less than the count
    const owedCurrencies = owed.length > 3
        ? `${owed.length} currencies`
        : new Intl.ListFormat("en", { type: "conjunction" }).format(owed.map(([code]) => code));
    const lines = (totals: MoneyByCurrency) => glanceLines(totals, currency, locale);
    // Only an account that has sent an invoice can have had them all paid
    const everSent = data.invoices.some((invoice) => invoice.status !== "draft");

    const revenueChange = Object.values(stats.previousMonthEarnings).some((amount) => amount > 0)
        ? comparableChange(stats.monthlyEarnings, stats.previousMonthEarnings)
        : null;
    const previousMonth = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(
        new Date(`${todayISO().slice(0, 7)}-01T00:00:00Z`).getTime() - 24 * 60 * 60 * 1000
    );

    const dueSoon = stats.forecastCount > 0
        ? <>Includes {moneyTotals(stats.forecast30d, locale, currency)} due in the next 30 days</>
        : hasOwed
            ? <>Nothing more falls due in the next 30 days</>
            : everSent
                ? <>Every sent invoice has been paid</>
                : <>No invoices sent yet</>;

    return (
        <section
            aria-labelledby="owed-title"
            className={cn(
                "relative isolate flex flex-col rounded-panel bg-wr-statement p-[18px] text-wr-on-statement @2xl/page:p-6",
                insightsOpen && "@max-4xl/page:rounded-b-none",
                className
            )}
        >
            <StatementContours />
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 [grid-template-areas:'label_meta'_'amount_amount'_'note_note'] @md/page:[grid-template-areas:'label_meta'_'amount_note'] @4xl/page:[grid-template-areas:'label_meta'_'amount_amount'_'note_note']">
                <h2 id="owed-title" className="text-title font-semibold text-wr-frost [grid-area:label]">Owed to you</h2>
                <p className="justify-self-end text-right text-meta font-medium text-wr-frost tabular-nums [grid-area:meta] @2xl/page:text-body">
                    {hasOwed
                        ? <>{stats.invoicesSent} unpaid {stats.invoicesSent === 1 ? "invoice" : "invoices"} in {owedCurrencies}</>
                        : "Nothing unpaid"}
                </p>
                <div className="mt-1 min-w-0 tabular-nums [grid-area:amount] @4xl/page:mt-2 @4xl/page:mb-2.5">
                    <MoneyStack
                        lines={lines(stats.outstanding)}
                        rolling
                        firstClassName="text-hero leading-none font-semibold tracking-[-0.04em] @4xl/page:text-display"
                        restClassName="mt-1.5 text-lead leading-tight font-semibold tracking-[-0.02em] text-wr-frost"
                        moreClassName="mt-1.5 text-wr-frost hover:text-wr-on-statement focus-visible:ring-wr-mint"
                    />
                </div>
                <p className="mt-2 justify-self-start text-left text-body @md/page:mt-1 @md/page:max-w-[16rem] @md/page:justify-self-end @md/page:self-center @md/page:text-right leading-snug font-semibold text-balance [grid-area:note] @4xl/page:relative @4xl/page:mt-0 @4xl/page:max-w-none @4xl/page:justify-self-start @4xl/page:pl-[22px] @4xl/page:text-left @4xl/page:text-title @4xl/page:font-medium">
                    {/* The hook ties the note to the figure above: it is part of that balance, not added to it */}
                    <span className="absolute top-0 left-1 hidden h-[18px] w-2 rounded-bl-chip border-b-[1.5px] border-l-[1.5px] border-wr-frost @4xl/page:block" aria-hidden />
                    {dueSoon}
                </p>
            </div>

            <dl className="mt-4 mb-4 grid grid-cols-2 gap-4 border-t border-wr-seam pt-4 @4xl/page:mt-[18px]">
                <Metric
                    label="Received this month"
                    totals={stats.monthlyEarnings}
                    locale={locale}
                    currency={currency}
                    note={revenueChange
                        ? <span className={revenueChange.startsWith("-") ? "text-wr-frost" : "text-wr-mint"}>{revenueChange} vs {previousMonth}</span>
                        : <span className="font-medium text-wr-frost">So far this month</span>}
                />
                <Metric
                    label="Left to invoice"
                    totals={stats.unbilled}
                    locale={locale}
                    currency={currency}
                    note={<span className="font-medium text-wr-frost">Fees, time and expenses not billed</span>}
                />
            </dl>

            <button
                type="button"
                onClick={onToggleInsights}
                aria-expanded={insightsOpen}
                aria-controls={insightsId}
                className="group mt-auto flex min-h-11 w-full items-center justify-between border-t border-wr-seam pt-3.5 text-left text-title font-semibold focus-visible:outline-none"
            >
                <span className="rounded-sm group-focus-visible:ring-2 group-focus-visible:ring-wr-mint group-focus-visible:ring-offset-4 group-focus-visible:ring-offset-wr-statement">
                    Client insights
                    {!insightsOpen && riskCount > 0 && (
                        <span className="ml-2.5 rounded-badge border border-wr-seam px-2 py-px text-meta font-semibold text-wr-frost tabular-nums">
                            {riskCount} revenue {riskCount === 1 ? "risk" : "risks"}
                        </span>
                    )}
                </span>
                <ChevronDownIcon
                    className={cn("size-[18px] text-wr-frost transition-transform duration-200 group-hover:text-wr-on-statement motion-reduce:transition-none", insightsOpen && "rotate-180")}
                    aria-hidden
                />
            </button>
        </section>
    );
}

function Metric({ label, totals, locale, currency, note }: {
    label: string;
    totals: MoneyByCurrency;
    locale: string;
    currency: string;
    note: React.ReactNode;
}) {
    return (
        <div className="min-w-0">
            <dt className="text-meta font-semibold text-wr-frost @2xl/page:text-body">{label}</dt>
            <dd className="mt-1 tabular-nums @4xl/page:mt-1.5">
                <MoneyStack
                    lines={glanceLines(totals, currency, locale)}
                    rolling
                    firstClassName="text-heading leading-tight font-semibold tracking-[-0.02em] @4xl/page:text-page"
                    restClassName="text-title font-semibold text-wr-frost"
                    moreClassName="text-wr-frost hover:text-wr-on-statement focus-visible:ring-wr-mint"
                />
            </dd>
            <dd className="mt-1 hidden text-meta font-semibold @4xl/page:block">{note}</dd>
        </div>
    );
}

/**
 * Statement figures are read at a glance, so they drop the pennies, unless that would change what is
 * read: an amount under 1 but not 0 ("£0" with 30p left to invoice), or one that rounds up ("£5,000" for £4,999.99).
 */
function glanceLines(totals: MoneyByCurrency, currency: string, locale: string) {
    return moneyEntries(totals, currency).map(([code, amount]) => ({
        code,
        text: formatMoney(amount, code, locale, { whole: amount === 0 || (Math.abs(amount) >= 1 && Math.round(amount) === Math.trunc(amount)) }),
    }));
}
