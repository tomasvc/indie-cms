import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getClientRevenueBreakdown, getFinancialSummary, getRepeatBusinessData, type ClientRevenueSegment } from "@/lib/dashboard/financials";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice, Profile } from "@/types";
import { moneyTotals } from "./workroom";

/** Deepest last, so the biggest client gets the lightest, most visible arc. */
const SEGMENT_COLORS = ["var(--wr-mint)", "#60b494", "#498475", "#335f56", "#2a4d45"];
const MAX_CLIENTS = 4;

/**
 * Client insights, behind the statement's disclosure: who the paid revenue came from,
 * how much of it is repeat business, and how fast clients pay.
 */
export function ClientInsights({ data, profile, id, className }: {
    data: DashboardCoreData;
    profile: Profile;
    id: string;
    className?: string;
}) {
    const locale = profile.language || "en";
    const invoices = data.invoices as unknown as Invoice[];
    const { pieData, currency, otherCurrencies } = getClientRevenueBreakdown(data.clients, invoices);
    const { overallPercent } = getRepeatBusinessData(data.clients, invoices);
    const { avgDaysToPay } = getFinancialSummary(invoices);

    const segments = groupSmallClients(pieData);
    const total = segments.reduce((sum, segment) => sum + segment.value, 0);
    const hasRevenue = !!currency && total > 0;
    const alsoPaid = Object.values(otherCurrencies).some((amount) => amount > 0)
        ? moneyTotals(otherCurrencies, locale, profile.currency || "USD")
        : null;

    return (
        <section
            id={id}
            aria-labelledby={`${id}-title`}
            className={cn(
                "rounded-[21px] bg-wr-statement px-[18px] pb-5 text-wr-on-statement dark:border dark:border-wr-seam",
                // On phones the band continues the statement above it; from tablet width up it is its own row
                "@max-4xl/dash:-mt-4 @max-4xl/dash:rounded-t-none @max-4xl/dash:dark:border-t-0",
                "@4xl/dash:px-7 @4xl/dash:py-6",
                "animate-in fade-in-0 slide-in-from-top-1 duration-200 motion-reduce:animate-none",
                className
            )}
        >
            <div className="grid gap-x-9 gap-y-4 border-t border-wr-seam pt-4 @4xl/dash:grid-cols-[minmax(0,1fr)_minmax(14rem,0.5fr)] @4xl/dash:border-t-0 @4xl/dash:pt-0">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-3 [grid-template-areas:'head_head'_'donut_legend'] @4xl/dash:gap-x-8 @4xl/dash:[grid-template-areas:'donut_head'_'donut_legend']">
                    <div className="flex items-baseline justify-between gap-3 [grid-area:head] @4xl/dash:self-end">
                        <h3 id={`${id}-title`} className="text-[15px] font-semibold @4xl/dash:text-[17px] @4xl/dash:font-bold">Revenue by client</h3>
                        <p className="text-[13px] font-medium text-wr-frost">
                            {currency ? `All-time paid · ${currency}` : "All-time paid"}
                        </p>
                    </div>

                    {hasRevenue ? (
                        <>
                            <Donut
                                segments={segments}
                                total={total}
                                label={formatMoney(total, currency, locale, { compact: true })}
                                className="[grid-area:donut]"
                            />
                            <div className="self-start [grid-area:legend] @4xl/dash:self-auto">
                                <ul className="grid gap-2">
                                    {segments.map((segment, index) => (
                                        <li key={segment.name} className="grid grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-x-2.5 text-[14px] font-medium tabular-nums @4xl/dash:grid-cols-[10px_minmax(0,1fr)_auto_3.5rem] @4xl/dash:gap-x-4 @4xl/dash:text-[15px]">
                                            <span className="size-2.5 rounded-[3px]" style={{ background: SEGMENT_COLORS[index] }} aria-hidden />
                                            <span className="truncate">{segment.name}</span>
                                            <span className="hidden text-right @4xl/dash:block">{formatMoney(segment.value, currency, locale, { whole: true })}</span>
                                            <span className="text-right">{segment.percent}%</span>
                                        </li>
                                    ))}
                                </ul>
                                {alsoPaid && <p className="mt-3 text-[13px] font-medium text-wr-frost">Also paid in other currencies: {alsoPaid}</p>}
                            </div>
                        </>
                    ) : (
                        <p className="col-span-2 rounded-[12px] border border-dashed border-wr-seam px-4 py-5 text-[14px] font-medium text-wr-frost">
                            This fills in once a client has paid an invoice.
                        </p>
                    )}
                </div>

                <dl className="grid content-center gap-2.5 border-t border-wr-seam pt-4 @4xl/dash:gap-5 @4xl/dash:border-t-0 @4xl/dash:border-l @4xl/dash:pt-0 @4xl/dash:pl-9">
                    <Figure label="Revenue from repeat clients" value={hasRevenue ? `${overallPercent}%` : "—"} />
                    <Figure label="Average time to pay" value={avgDaysToPay != null ? `${Math.round(avgDaysToPay)} ${Math.round(avgDaysToPay) === 1 ? "day" : "days"}` : "—"} />
                </dl>
            </div>
        </section>
    );
}

function Figure({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-baseline justify-between gap-4 @4xl/dash:block">
            <dt className="text-[14px] font-medium text-wr-frost @4xl/dash:text-[15px]">{label}</dt>
            <dd className="text-[15px] font-semibold tabular-nums @4xl/dash:mt-1 @4xl/dash:text-[32px] @4xl/dash:leading-none @4xl/dash:tracking-[-0.03em]">{value}</dd>
        </div>
    );
}

/** The four biggest clients by name, everyone else as one "Other clients" arc. */
function groupSmallClients(pieData: ClientRevenueSegment[]): ClientRevenueSegment[] {
    if (pieData.length <= MAX_CLIENTS + 1) return pieData;
    const top = pieData.slice(0, MAX_CLIENTS);
    const rest = pieData.slice(MAX_CLIENTS);
    return [
        ...top,
        {
            name: `${rest.length} other clients`,
            value: rest.reduce((sum, segment) => sum + segment.value, 0),
            percent: rest.reduce((sum, segment) => sum + segment.percent, 0),
        },
    ];
}

const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Space between arcs, in the same units as the circumference. */
const GAP = 2.5;

function Donut({ segments, total, label, className }: {
    segments: ClientRevenueSegment[];
    total: number;
    label: string;
    className?: string;
}) {
    const gap = segments.length > 1 ? GAP : 0;
    let start = 0;
    const arcs = segments.map((segment, index) => {
        const length = (segment.value / total) * CIRCUMFERENCE;
        const arc = { color: SEGMENT_COLORS[index], start, length };
        start += length;
        return arc;
    });

    return (
        <div
            className={cn("relative grid size-[112px] place-items-center @4xl/dash:size-[136px]", className)}
            role="img"
            aria-label={`Paid revenue ${label}, by client: ${segments.map((segment) => `${segment.name} ${segment.percent}%`).join(", ")}`}
        >
            <svg viewBox="0 0 108 108" className="absolute inset-0 size-full -rotate-90" aria-hidden>
                {arcs.map((arc) => (
                    <circle
                        key={arc.start}
                        cx="54"
                        cy="54"
                        r={RADIUS}
                        fill="none"
                        stroke={arc.color}
                        strokeWidth="18"
                        strokeDasharray={`${Math.max(arc.length - gap, 0.5)} ${CIRCUMFERENCE}`}
                        strokeDashoffset={-arc.start}
                    />
                ))}
            </svg>
            <span className="relative text-[18px] font-bold tracking-[-0.02em] tabular-nums @4xl/dash:text-[20px]" aria-hidden>{label}</span>
        </div>
    );
}
