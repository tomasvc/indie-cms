import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getClientRevenueBreakdown, getFinancialSummary, getRepeatBusinessData, type ClientRevenueSegment } from "@/lib/dashboard/financials";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice, Profile } from "@/types";
import { moneyTotals } from "@/components/workroom";
import { RevenueWarningText } from "./revenue-warning-text";

/** Deepest last, so the biggest client gets the lightest, most visible arc. */
/* Every palette defines the ramp in workroom.css (derived from mint and seam; Forest keeps its own) */
const SEGMENT_COLORS = [
    "var(--wr-mint)",
    "var(--wr-donut-2)",
    "var(--wr-donut-3)",
    "var(--wr-donut-4)",
    "var(--wr-donut-5)",
];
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
    const { pieData, currency, otherCurrencies, warnings } = getClientRevenueBreakdown(data.clients, invoices);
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
                "rounded-panel bg-wr-statement px-[18px] pb-5 text-wr-on-statement",
                // On phones the band continues the statement above it; from tablet width up it is its own row
                "@max-4xl/page:-mt-4 @max-4xl/page:rounded-t-none",
                "@4xl/page:px-7 @4xl/page:py-6",
                className
            )}
        >
            <div className="grid gap-x-9 gap-y-4 border-t border-wr-seam pt-4 @4xl/page:grid-cols-[minmax(0,1fr)_minmax(14rem,0.5fr)] @4xl/page:border-t-0 @4xl/page:pt-0">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-3 [grid-template-areas:'head_head'_'donut_legend'] @4xl/page:gap-x-8 @4xl/page:[grid-template-areas:'donut_head'_'donut_legend']">
                    <div className="flex items-baseline justify-between gap-3 [grid-area:head] @4xl/page:self-end">
                        <h3 id={`${id}-title`} className="text-title font-semibold @4xl/page:text-lead @4xl/page:font-bold">Revenue by client</h3>
                        <p className="text-meta font-medium text-wr-frost">
                            {currency ? `All-time paid in ${currency}` : "All-time paid"}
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
                            <div className="self-start [grid-area:legend] @4xl/page:self-auto">
                                <ul className="grid gap-2">
                                    {segments.map((segment, index) => (
                                        <li key={segment.name} className="grid grid-cols-[10px_minmax(0,1fr)_auto] items-center gap-x-2.5 text-body font-medium tabular-nums @4xl/page:grid-cols-[10px_minmax(0,1fr)_auto_3.5rem] @4xl/page:gap-x-4 @4xl/page:text-title">
                                            <span className="size-2.5 rounded-mark" style={{ background: SEGMENT_COLORS[index] }} aria-hidden />
                                            <span dir="auto" className="truncate text-left">{segment.name}</span>
                                            <span className="hidden text-right @4xl/page:block">{formatMoney(segment.value, currency, locale, { whole: true })}</span>
                                            <span className="text-right">{segment.percent}%</span>
                                        </li>
                                    ))}
                                </ul>
                                {alsoPaid && <p className="mt-3 text-meta font-medium text-wr-frost">Also paid in other currencies: {alsoPaid}</p>}
                                {warnings.length > 0 && (
                                    // Risks read off the same paid revenue, so they sit under it rather than in the to-do list
                                    <ul aria-label="Revenue risks" className="mt-4 grid gap-1.5 border-t border-wr-seam pt-3">
                                        {warnings.map((warning, index) => (
                                            <li key={index} className="flex items-start gap-2 text-meta font-medium text-wr-frost [&_strong]:font-semibold [&_strong]:text-wr-on-statement">
                                                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-wr-mint" aria-hidden />
                                                <span className="min-w-0 [overflow-wrap:anywhere]"><RevenueWarningText warning={warning} /></span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </>
                    ) : (
                        <p className="col-span-2 rounded-control border border-dashed border-wr-seam px-4 py-5 text-body font-medium text-wr-frost">
                            This fills in once a client has paid an invoice.
                        </p>
                    )}
                </div>

                <dl className="grid content-center gap-2.5 border-t border-wr-seam pt-4 @4xl/page:gap-5 @4xl/page:border-t-0 @4xl/page:border-l @4xl/page:pt-0 @4xl/page:pl-9">
                    <Figure label="Revenue from repeat clients" value={hasRevenue ? `${overallPercent}%` : "—"} />
                    <Figure label="Average time to pay" value={avgDaysToPay != null ? `${Math.round(avgDaysToPay)} ${Math.round(avgDaysToPay) === 1 ? "day" : "days"}` : "—"} />
                </dl>
            </div>
        </section>
    );
}

function Figure({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-baseline justify-between gap-4 @4xl/page:block">
            <dt className="text-body font-medium text-wr-frost @4xl/page:text-title">{label}</dt>
            <dd className="text-title font-semibold tabular-nums @4xl/page:mt-1 @4xl/page:text-page @4xl/page:leading-none @4xl/page:tracking-[-0.03em]">{value}</dd>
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
/**
 * The centre label's size cap, in container units per character. The hole is 70/108 of the donut
 * (65cqi); a bold tabular character is about 0.6em wide, so 85cqi / characters keeps the label
 * within about 51cqi, clear of the ring at any length ("$48K", "$153.4M", "153,4 Mio. €").
 */
const LABEL_FIT = 85;

/** Characters in a label, counting spaces and punctuation, which are narrow, as less than one. */
function labelWidth(label: string) {
    let width = 0;
    for (const char of label) width += /[\s.,'’]/.test(char) ? 0.4 : 1;
    return Math.max(width, 1);
}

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
            className={cn("@container relative grid size-[112px] place-items-center @4xl/page:size-[136px]", className)}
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
            <span
                className="relative text-[length:min(var(--text-lead),var(--fit))] leading-none font-bold tracking-[-0.02em] whitespace-nowrap tabular-nums @4xl/page:text-[length:min(var(--text-heading),var(--fit))]"
                style={{ "--fit": `${(LABEL_FIT / labelWidth(label)).toFixed(2)}cqi` } as React.CSSProperties}
                aria-hidden
            >
                {label}
            </span>
        </div>
    );
}
