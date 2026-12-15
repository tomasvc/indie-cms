import { ChevronDownIcon } from "lucide-react";
import { formatMoney, moneyEntries, type MoneyByCurrency } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * Workroom primitives shared by the dashboard sections, so every panel, tile and row action
 * uses one vocabulary. Tokens live in globals.css under `.workroom`.
 */

/** A white panel on the paper ground. Its own container, so rows can reflow by panel width. */
export const panelClass = "@container rounded-[21px] bg-card text-card-foreground px-[18px] pt-5 pb-2 @2xl/dash:px-[26px] @2xl/dash:pt-[22px]";

/** Row actions (Record payment, Open task, Invoice time): one size everywhere, 44px tall on touch layouts. */
export const rowActionClass = "h-11 w-[9.5rem] rounded-[12px] px-3 text-[14px] font-semibold @4xl/dash:h-10";

/** Header actions: same shape as row actions, a step larger. */
export const headerActionClass = "h-11 rounded-[12px] px-3.5 text-[14px] font-semibold";

export function SectionTitle({ id, children, className }: { id?: string; children: React.ReactNode; className?: string }) {
    return (
        <h2 id={id} className={cn("text-[18px] font-bold leading-tight tracking-[-0.01em]", className)}>
            {children}
        </h2>
    );
}

const TILE_TONE = {
    late: "bg-wr-warn text-wr-late",
    muted: "bg-wr-tile text-foreground",
    ok: "bg-wr-soft text-primary",
} as const;

/** The 40px rounded square that leads a row. */
export function IconTile({ tone, children, className }: { tone: keyof typeof TILE_TONE; children: React.ReactNode; className?: string }) {
    return (
        <span
            className={cn("grid size-10 shrink-0 place-items-center rounded-[12px] [&_svg]:size-[18px]", TILE_TONE[tone], className)}
            aria-hidden
        >
            {children}
        </span>
    );
}

/** Dashboard money: whole amounts print without ".00", real cents stay. Always currency-aware. */
export function money(amount: number, currency: string, locale: string) {
    const value = Number.isFinite(amount) ? amount : 0;
    return formatMoney(value, currency, locale, { whole: Math.round(value * 100) % 100 === 0 });
}

/** One figure per currency, largest first, never added across currencies. */
export function moneyTotals(totals: MoneyByCurrency, locale: string, fallbackCurrency: string) {
    return moneyEntries(totals, fallbackCurrency).map(([code, amount]) => money(amount, code, locale)).join(" · ");
}

/** The company when there is one, else the contact: short enough for one row. */
export function clientName(client: { name: string; company?: string | null } | null | undefined, fallback = "No client") {
    if (!client) return fallback;
    return client.company?.trim() || client.name;
}

/** Client or project monogram, for rows that belong to a client. */
export function initials(name: string) {
    const words = name.trim().split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word));
    if (words.length === 0) return "·";
    if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
}

/** "16 Dec" this year, "16 Dec 2025" otherwise, in the user's locale. */
export function shortDate(isoDate: string, locale: string, today: string) {
    const date = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
    const sameYear = isoDate.slice(0, 4) === today.slice(0, 4);
    return new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        ...(sameYear ? {} : { year: "numeric" }),
        timeZone: "UTC",
    }).format(date);
}

/**
 * On phones a long list folds behind its heading; from tablet width up it is always open
 * and the toggle disappears.
 */
export function FoldToggle({ open, onToggle, controls, label, summary }: {
    open: boolean;
    onToggle: () => void;
    controls: string;
    label: string;
    summary: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={controls}
            aria-label={`${open ? "Hide" : "Show"} ${label}`}
            className="-my-2 -mr-2 flex min-h-11 items-center gap-3 rounded-[12px] px-2 text-[15px] font-semibold text-muted-foreground tabular-nums hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none @4xl/dash:hidden"
        >
            {summary}
            <ChevronDownIcon className={cn("size-5 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
        </button>
    );
}
