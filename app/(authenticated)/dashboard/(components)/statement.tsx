import { ChevronDownIcon } from "lucide-react";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getTopStatsData } from "@/lib/dashboard/top-stats";
import { comparableChange, formatMoney, moneyEntries, todayISO, type MoneyByCurrency } from "@/lib/money";
import { RollingText } from "@/components/rolling-text";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types";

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
 * (not extra income), then this month's payments and agreed fees still to invoice.
 */
export function Statement({ data, profile, insightsOpen, onToggleInsights, insightsId, className }: StatementProps) {
    const locale = profile.language || "en";
    const currency = profile.currency || "USD";
    const stats = getTopStatsData(
        data.projects.map((project) => ({ id: project.id, value: project.value, status: project.status, currency: project.currency })),
        data.invoices,
        data.portfolio
    );

    const owed = moneyEntries(stats.outstanding, currency);
    const hasOwed = stats.invoicesSent > 0;
    const owedCurrencies = owed.map(([code]) => code).join(", ");

    const revenueChange = Object.values(stats.previousMonthEarnings).some((amount) => amount > 0)
        ? comparableChange(stats.monthlyEarnings, stats.previousMonthEarnings)
        : null;
    const previousMonth = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(
        new Date(`${todayISO().slice(0, 7)}-01T00:00:00Z`).getTime() - 24 * 60 * 60 * 1000
    );

    const dueSoon = stats.forecastCount > 0
        ? <>Includes {moneyEntries(stats.forecast30d, currency).map(([code, amount]) => formatMoney(amount, code, locale, { whole: true })).join(" + ")} due in the next 30 days</>
        : hasOwed
            ? <>Nothing more falls due in the next 30 days</>
            : <>Every sent invoice has been paid</>;

    return (
        <section
            aria-labelledby="owed-title"
            className={cn(
                "flex flex-col rounded-[21px] bg-wr-statement p-[18px] text-wr-on-statement dark:border dark:border-wr-seam @2xl/dash:p-6",
                insightsOpen && "@max-4xl/dash:rounded-b-none",
                className
            )}
        >
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 [grid-template-areas:'label_meta'_'amount_note'] @4xl/dash:[grid-template-areas:'label_meta'_'amount_amount'_'note_note']">
                <h2 id="owed-title" className="text-[15px] font-semibold text-wr-frost [grid-area:label]">Owed to you</h2>
                <p className="justify-self-end text-right text-[13px] font-medium text-wr-frost tabular-nums [grid-area:meta] @2xl/dash:text-[14px]">
                    {hasOwed
                        ? <>{stats.invoicesSent} unpaid {stats.invoicesSent === 1 ? "invoice" : "invoices"} · {owedCurrencies}</>
                        : "Nothing unpaid"}
                </p>
                <div className="mt-1 tabular-nums [grid-area:amount] @4xl/dash:mt-2 @4xl/dash:mb-2.5">
                    {owed.map(([code, amount], index) => (
                        <p
                            key={code}
                            className={index === 0
                                ? "text-[36px] leading-none font-semibold tracking-[-0.04em] @4xl/dash:text-[52px]"
                                : "mt-1.5 text-[18px] leading-tight font-semibold tracking-[-0.02em] text-wr-frost"}
                        >
                            <RollingText value={formatMoney(amount, code, locale, { whole: true })} />
                        </p>
                    ))}
                </div>
                <p className="mt-1 max-w-[16rem] justify-self-end self-center text-right text-[14px] leading-snug font-semibold text-balance [grid-area:note] @4xl/dash:relative @4xl/dash:mt-0 @4xl/dash:max-w-none @4xl/dash:justify-self-start @4xl/dash:pl-[22px] @4xl/dash:text-left @4xl/dash:text-[15px] @4xl/dash:font-medium">
                    {/* The hook ties the note to the figure above: it is part of that balance, not added to it */}
                    <span className="absolute top-0 left-1 hidden h-[18px] w-2 rounded-bl-[6px] border-b-[1.5px] border-l-[1.5px] border-wr-frost @4xl/dash:block" aria-hidden />
                    {dueSoon}
                </p>
            </div>

            <dl className="mt-4 mb-4 grid grid-cols-2 gap-4 border-t border-wr-seam pt-4 @4xl/dash:mt-[18px]">
                <Metric
                    label="Paid this month"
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
                    note={<span className="font-medium text-wr-frost">Agreed fees not billed</span>}
                />
            </dl>

            <button
                type="button"
                onClick={onToggleInsights}
                aria-expanded={insightsOpen}
                aria-controls={insightsId}
                className="group mt-auto flex min-h-11 w-full items-center justify-between border-t border-wr-seam pt-3.5 text-left text-[15px] font-semibold focus-visible:outline-none"
            >
                <span className="rounded-sm group-focus-visible:ring-2 group-focus-visible:ring-wr-mint group-focus-visible:ring-offset-4 group-focus-visible:ring-offset-wr-statement">
                    Client insights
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
            <dt className="text-[13px] font-semibold text-wr-frost @2xl/dash:text-[14px]">{label}</dt>
            <dd className="mt-1 tabular-nums @4xl/dash:mt-1.5">
                {moneyEntries(totals, currency).map(([code, amount], index) => (
                    <span
                        key={code}
                        className={index === 0
                            ? "block text-[24px] leading-tight font-semibold tracking-[-0.02em] @4xl/dash:text-[28px]"
                            : "block text-[15px] font-semibold text-wr-frost"}
                    >
                        <RollingText value={formatMoney(amount, code, locale, { whole: true })} />
                    </span>
                ))}
            </dd>
            <dd className="mt-1 hidden text-[13px] font-semibold @4xl/dash:block">{note}</dd>
        </div>
    );
}
