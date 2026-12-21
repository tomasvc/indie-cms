import { ChevronDownIcon } from "lucide-react";
import { RollingText } from "@/components/rolling-text";
import { capList, formatMoney, moneyEntries, type MoneyByCurrency } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * Workroom primitives shared by the dashboard sections, so every panel, tile and row action
 * uses one vocabulary. Tokens live in globals.css under `.workroom`.
 */

/** The product mark: the rail's logo, also used on the sign-in pages. */
export function LogoMark({ className }: { className?: string }) {
    return (
        <span className={cn("grid size-10 place-items-center rounded-control bg-wr-mist text-title font-extrabold text-wr-on-lime", className)} aria-hidden>
            W
        </span>
    );
}

/** A white panel on the paper ground. Its own container, so rows can reflow by panel width. */
export const panelClass = "@container rounded-panel bg-card text-card-foreground px-[18px] pt-5 pb-2 @2xl/page:px-[26px] @2xl/page:pt-[22px]";

/** Row actions (Record payment, Open task, Invoice time): one size everywhere, 44px tall on touch layouts. */
/**
 * A row's next step, as a quiet text button. The row itself is the link to its object; with a mouse the
 * action shows when the row is hovered or focused, and on touch it stays visible. Rows set `group/row`.
 */
export const rowActionClass =
    "relative z-10 h-11 justify-self-end rounded-control px-3 text-body font-semibold text-primary transition-opacity duration-150 hover:bg-wr-soft hover:text-primary @4xl/page:h-10 pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 group-focus-within/row:opacity-100";

/**
 * A row title link whose ::after covers the whole row (which is `relative`), without deciding how its
 * text fits: rowLinkClass truncates it to one line, others clamp it. Hovering the row's own action
 * button drops the underline, so the row doesn't suggest the click will open it.
 */
export const rowLinkCoverClass =
    "underline-offset-4 group-hover/row:underline group-has-[[data-slot=button]:hover]/row:no-underline focus-visible:outline-none after:absolute after:inset-0 after:rounded-row focus-visible:after:ring-2 focus-visible:after:ring-ring";

/** The title link of a row whose whole area is the link: its ::after covers the row (which is `relative`). */
export const rowLinkClass =
    "block truncate underline-offset-4 group-hover/row:underline group-has-[[data-slot=button]:hover]/row:no-underline focus-visible:outline-none after:absolute after:inset-0 after:rounded-row focus-visible:after:ring-2 focus-visible:after:ring-ring";

/** Header actions: same shape as row actions, a step larger. */
export const headerActionClass = "h-11 rounded-control px-3.5 text-body font-semibold";

export function SectionTitle({ id, children, className }: { id?: string; children: React.ReactNode; className?: string }) {
    return (
        <h2 id={id} className={cn("text-lead font-bold leading-tight tracking-[-0.01em]", className)}>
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
            className={cn("grid size-10 shrink-0 place-items-center rounded-control [&_svg]:size-[18px]", TILE_TONE[tone], className)}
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

/**
 * Small facts on one line, told apart by a short hairline rather than a dot (`.meta-line` in
 * globals.css). Falsy children are skipped, so optional facts can be written inline.
 */
export function MetaLine({ children, className }: { children: React.ReactNode; className?: string }) {
    return <span className={cn("meta-line", className)}>{children}</span>;
}

/**
 * One figure per currency, the home currency first, never added across currencies. Past `max`
 * the rest are counted instead of listed ("$9,190 & £1,344 & 8 more currencies"), so a row never
 * runs on; pass `Infinity` for the full list, as a title for instance.
 */
export function moneyTotals(totals: MoneyByCurrency, locale: string, fallbackCurrency: string, max = 3) {
    const { shown, hidden } = capList(moneyEntries(totals, fallbackCurrency), max);
    const parts = shown.map(([code, amount]) => money(amount, code, locale));
    if (hidden.length > 0) parts.push(`${hidden.length} more ${hidden.length === 1 ? "currency" : "currencies"}`);
    return parts.join(" & ");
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

/** "16 Dec" within about six months of today, "16 Dec 2025" further off, in the user's locale. */
export function shortDate(isoDate: string, locale: string, today: string) {
    const date = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
    // The year shows only when the day and month alone could point to another year: within about six
    // months of today they can only mean the nearest one, so "Jan 6" in December needs no "2027"
    const days = Math.abs(date.getTime() - new Date(`${today.slice(0, 10)}T00:00:00Z`).getTime()) / 86_400_000;
    const sameYear = days < 183;
    return new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        ...(sameYear ? {} : { year: "numeric" }),
        timeZone: "UTC",
    }).format(date);
}

/**
 * The one date a project row shows: when it finished if it's done, otherwise when it's due,
 * flagged late once the due date has passed. `lower` is for use mid-sentence ("In review · due Dec 26").
 */
export function projectDateLine(
    project: { status: string; due_date?: string | null; completed_date?: string | null },
    locale: string,
    today: string,
    { lower = false }: { lower?: boolean } = {}
): { text: string; late: boolean } {
    const word = (text: string) => (lower ? text.toLowerCase() : text);
    const done = project.completed_date?.slice(0, 10);
    if (project.status === "completed" && done) return { text: `${word("Completed")} ${shortDate(done, locale, today)}`, late: false };
    const due = project.due_date?.slice(0, 10);
    if (!due) return { text: word("No due date"), late: false };
    const late = due < today && project.status !== "completed" && project.status !== "archived";
    return { text: `${late ? word("Overdue since") : word("Due")} ${shortDate(due, locale, today)}`, late };
}

/**
 * On phones a long list folds behind its heading (the whole heading row is the tap target: give it
 * `relative`); from tablet width up it is always open and the toggle disappears.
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
            // The ::after stretches the tap target over the whole heading row (give the row `relative`), so
            // tapping the section's title opens it too, not only the count and chevron
            className="-my-2 -mr-2 flex min-h-11 items-center gap-3 rounded-control px-2 text-title font-semibold text-muted-foreground tabular-nums after:absolute after:inset-0 after:content-[''] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none @4xl/page:hidden"
        >
            {summary}
            <ChevronDownIcon className={cn("size-5 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
        </button>
    );
}

/** The page title, one size on every signed-in page (the dashboard's). */
export const pageTitleClass = "text-heading leading-[1.15] font-bold tracking-[-0.025em] @xl/page:text-page @xl/page:leading-[1.1] @xl/page:tracking-[-0.03em] @4xl/page:text-hero";

/**
 * A page's header: title, an optional line under it, and the page's actions. On phones the
 * actions wrap below the title and share the row.
 */
export function PageHeader({ title, description, leading, actions, actionsClassName, className }: {
    title: React.ReactNode;
    description?: React.ReactNode;
    /** Sits before the title, such as a project's colour tile. */
    leading?: React.ReactNode;
    actions?: React.ReactNode;
    /** On the actions' row, e.g. `phoneHiddenClass` when a StickyActions bar carries them on phones. */
    actionsClassName?: string;
    className?: string;
}) {
    return (
        <header className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3 @xl/page:gap-y-4", className)}>
            <div className="flex min-w-0 items-center gap-3 @xl/page:gap-4">
                {leading}
                <div className="min-w-0">
                    <h1 className={cn(pageTitleClass, "text-balance")}>{title}</h1>
                    {description && <div className="mt-1 text-body font-medium text-muted-foreground @xl/page:mt-1.5 @xl/page:text-title">{description}</div>}
                </div>
            </div>
            {actions && <div className={cn("flex w-full flex-wrap gap-2 *:flex-1 @xl/page:w-auto @xl/page:*:flex-none", actionsClassName)}>{actions}</div>}
        </header>
    );
}

/**
 * The progress bar and figure of a project row, as two grid cells. `progress` is null when the
 * project has no tasks; the row then says so instead of showing a figure nothing backs.
 */
export function ProgressCells({ title, progress, barClassName, figureClassName }: {
    title: string;
    progress: number | null;
    barClassName: string;
    figureClassName: string;
}) {
    if (progress === null) {
        return (
            <>
                <span className={cn(barClassName, "h-auto overflow-visible bg-transparent text-meta font-medium whitespace-nowrap text-muted-foreground")}>No tasks</span>
                <span className={figureClassName} aria-hidden />
            </>
        );
    }
    return (
        <>
            <span role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={`${title}: ${progress}% of tasks done`} className={cn(barClassName, "h-2 overflow-hidden rounded-full bg-border")}>
                <span className="block h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
            </span>
            <span className={cn(figureClassName, "text-right text-body font-bold tabular-nums")}>{progress}%</span>
        </>
    );
}

/** Lime is reserved for this: the one count on a screen that asks for action. */
export function CountBadge({ count, label, className }: { count: number; label: string; className?: string }) {
    return (
        <span className={cn("inline-grid h-7 min-w-7 place-items-center rounded-badge bg-wr-lime px-2 text-body font-extrabold text-wr-on-lime tabular-nums", className)}>
            <RollingText value={String(count)} />
            <span className="sr-only"> {label}</span>
        </span>
    );
}

/** One label–figure line in an aside list (a `dl`), such as a project's or client's money. */
export function FactRow({ label, value, note, first, accent, late }: {
    label: string;
    value: React.ReactNode;
    /** A line under the label qualifying the figure, e.g. how much of it sits in a draft. */
    note?: React.ReactNode;
    first?: boolean;
    accent?: boolean;
    late?: boolean;
}) {
    return (
        <div className={cn("flex items-baseline justify-between gap-3 py-3", !first && "border-t")}>
            <dt className="text-muted-foreground">
                {label}
                {note && <span className="mt-0.5 block text-meta font-medium">{note}</span>}
            </dt>
            <dd className={cn("text-right text-lead font-bold tabular-nums", accent && "text-primary", late && "text-wr-late")}>{value}</dd>
        </div>
    );
}

/**
 * One section of a long form (Settings, Edit project): a title and one line on what it affects in a
 * 13rem column, its fields beside it. Sections stack inside one panel, divided by rules.
 */
export function FormSection({ id, title, note, first, children }: { id: string; title: string; note?: string; first?: boolean; children: React.ReactNode }) {
    return (
        <section aria-labelledby={id} className={cn("grid gap-4 py-6 @3xl/page:grid-cols-[13rem_minmax(0,1fr)] @3xl/page:gap-10", first ? "pt-3" : "border-t")}>
            <div>
                <h2 id={id} className="text-title font-bold">{title}</h2>
                {note && <p className="mt-1 text-meta font-medium text-muted-foreground">{note}</p>}
            </div>
            <div className="grid min-w-0 gap-4">{children}</div>
        </section>
    );
}
