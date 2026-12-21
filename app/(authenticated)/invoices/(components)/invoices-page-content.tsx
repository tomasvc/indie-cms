"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RollingText } from "@/components/rolling-text";
import { useFlip } from "@/hooks/use-flip";
import { useFitToViewport } from "@/hooks/use-fit-to-viewport";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PlusIcon, SearchIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InvoiceDocument } from "@/components/invoice-document";
import { CollapsibleRow, useRecentlyPaid, type RowPhase } from "@/components/recently-paid";
import { clientName, CountBadge, headerActionClass, money, PageHeader, MetaLine, panelClass } from "@/components/workroom";
import { invoiceBalance, isOverdue, isPartPaid, invoiceRef } from "@/lib/helpers/invoices";
import { todayISO } from "@/lib/money";
import { invoiceQuery, invoicesQuery } from "@/lib/queries/invoices";
import { clientsQuery } from "@/lib/queries/clients";
import { projectsQuery } from "@/lib/queries/projects";
import { profileQuery, userQuery } from "@/lib/queries/account";
import { cn } from "@/lib/utils";
import { Segmented, SegmentCount } from "@/components/segmented";
import type { Client, Invoice, Project } from "@/types";
import { InvoiceActionBar } from "./invoice-action-bar";
import { InvoicePayments } from "./invoice-payments";
import { invoiceState, STATE_TONE_CLASS } from "./invoice-state";
import { MoneyStrip } from "./money-strip";
import { InvoiceDocumentSkeleton, InvoicesPageFallback } from "./invoices-fallback";
import { EmptyState } from "@/components/empty-state";

const TABS = [
    // Money that's out leads, as it does in the money strip above, then drafts waiting to go
    { id: "unpaid", label: "Unpaid" },
    { id: "send", label: "To send" },
    { id: "paid", label: "Paid" },
    { id: "void", label: "Void" },
    { id: "all", label: "All" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const IN_TAB: Record<Tab, (invoice: Invoice) => boolean> = {
    send: (invoice) => invoice.status === "draft",
    unpaid: (invoice) => invoice.status === "sent",
    paid: (invoice) => invoice.status === "paid",
    void: (invoice) => invoice.status === "void",
    all: () => true,
};

/** The tab an invoice lives in, besides All. */
const tabOf = (invoice: Invoice): Tab => TABS.find(({ id }) => id !== "all" && IN_TAB[id](invoice))?.id ?? "all";

/** Unpaid: overdue first, then the rest by due date. Paid: newest payment first. Otherwise newest first. */
function sortForTab(tab: Tab, invoices: Invoice[], today: string) {
    const rank = (invoice: Invoice) => (isOverdue(invoice, today) ? 0 : 1);
    const byDate = (key: "due_date" | "issue_date" | "paid_date", direction: 1 | -1) => (a: Invoice, b: Invoice) =>
        direction * (a[key] ?? "").localeCompare(b[key] ?? "");
    const sorted = [...invoices];
    if (tab === "unpaid") sorted.sort((a, b) => rank(a) - rank(b) || byDate("due_date", 1)(a, b));
    else if (tab === "paid") sorted.sort(byDate("paid_date", -1));
    else sorted.sort(byDate("issue_date", -1));
    return sorted;
}

/**
 * Invoices as a list beside the open invoice: picking one never leaves the page. Above both, the
 * money strip says what is owed and how much of it is late. On phones the list comes first and an
 * invoice opens as its own screen.
 */
export function InvoicesPageContent() {
    const { data: invoices } = useQuery(invoicesQuery);
    const { data: clients } = useQuery(clientsQuery);
    const { data: projects } = useQuery(projectsQuery);
    const { data: profile } = useQuery(profileQuery);
    if (!invoices || !clients || !projects || profile === undefined) return <InvoicesPageFallback />;
    return <InvoicesWorkspace invoices={invoices} clients={clients} projects={projects} locale={profile?.language || "en"} currency={profile?.currency || "USD"} />;
}

/** The page width, in rem, where the list and the open invoice sit side by side: `--container-split` in theme.css */
const SPLIT_REM = 52;

function InvoicesWorkspace({ invoices, clients, projects, locale, currency }: { invoices: Invoice[]; clients: Client[]; projects: Project[]; locale: string; currency: string }) {
    const today = todayISO();
    const searchParams = useSearchParams();
    const selectedParam = searchParams.get("invoice");
    const queryClient = useQueryClient();
    const recentlyPaid = useRecentlyPaid();
    const [tab, setTab] = useState<Tab>(() => {
        // A link to an invoice opens the tab it lives in. Otherwise the first tab with something in it:
        // money that's out, then drafts, then what's been paid, so the page never opens on an empty list
        const linked = invoices.find((invoice) => invoice.id === selectedParam);
        if (linked) return tabOf(linked);
        return (["unpaid", "send", "paid"] as const).find((id) => invoices.some(IN_TAB[id])) ?? "all";
    });
    const [query, setQuery] = useState("");
    const searchRef = useRef<HTMLInputElement>(null);
    // Read out by screen readers: the invoice that opened, or how many invoices a tab or search left
    const [announcement, setAnnouncement] = useState("");
    const pushedRef = useRef(false);
    const workspaceRef = useRef<HTMLDivElement>(null);
    // The list column ends 24px above the bottom of the window, wherever it starts
    const columnRef = useFitToViewport<HTMLDivElement>();
    const listRef = useFlip<HTMLUListElement>();
    // Back from an invoice on a phone: the list slides in from the side it left by
    const [returning, setReturning] = useState(false);

    const clientById = useMemo(() => new Map(clients.map((client) => [client.id, client])), [clients]);
    const projectById = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects]);

    // A payment recorded here counts as paid straight away, even before the refetch lands
    const counts = useMemo(() => {
        const current = invoices.map((invoice): Invoice => (recentlyPaid.entries[invoice.id] ? { ...invoice, status: "paid" } : invoice));
        const byTab = Object.fromEntries(TABS.map(({ id }) => [id, current.filter(IN_TAB[id]).length])) as Record<Tab, number>;
        // Overdue decides whether the Unpaid count wears lime, and goes in its screen reader label
        return { ...byTab, overdue: current.filter((invoice) => isOverdue(invoice, today)).length };
    }, [invoices, recentlyPaid.entries, today]);

    // Rows for the tab. A payment recorded here keeps its row in "To send" or "Unpaid" for a moment, as it
    // was, then collapses. A search looks through every invoice: the tab's own matches come first, then
    // the rest under the name of the tab they live in (`group`)
    const holdsPaid = tab === "send" || tab === "unpaid";
    const { rows, inTabCount } = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const snapshots = Object.values(recentlyPaid.entries).map((entry) => entry.invoice);
        const source = holdsPaid
            ? [...invoices.filter((invoice) => !recentlyPaid.paidIds.has(invoice.id)), ...snapshots]
            : invoices;
        const matches = (invoice: Invoice) => {
            if (!needle) return true;
            const client = clientById.get(invoice.client_id);
            return [invoice.code, `inv-${invoice.code}`, client?.name, client?.company, projectById.get(invoice.project_id)?.title]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(needle);
        };
        const own = sortForTab(tab, source.filter((invoice) => IN_TAB[tab](invoice) && matches(invoice)), today).map((invoice) => {
            const entry = holdsPaid ? recentlyPaid.entries[invoice.id] : undefined;
            const phase: RowPhase = entry ? (entry.leaving ? "leaving" : "paid") : "open";
            return { invoice, phase, group: null as Tab | null };
        });
        if (!needle || tab === "all") return { rows: own, inTabCount: own.length };
        const shownIds = new Set(own.map((row) => row.invoice.id));
        const elsewhere = TABS.filter(({ id }) => id !== tab && id !== "all").flatMap(({ id }) =>
            sortForTab(id, invoices.filter((invoice) => !shownIds.has(invoice.id) && IN_TAB[id](invoice) && matches(invoice)), today)
                .map((invoice) => ({ invoice, phase: "open" as RowPhase, group: id as Tab | null })));
        return { rows: [...own, ...elsewhere], inTabCount: own.length };
    }, [clientById, holdsPaid, invoices, projectById, query, recentlyPaid.entries, recentlyPaid.paidIds, tab, today]);

    const selectable = rows.filter((row) => row.phase !== "leaving");
    const selected = selectable.find((row) => row.invoice.id === selectedParam) ?? selectable[0] ?? null;
    // The invoice last shown in the panel. A tab or search with nothing in it keeps that one open beside the
    // empty list, rather than leaving half the page blank
    const [lastOpenId, setLastOpenId] = useState<string | null>(null);
    if (selected && selected.invoice.id !== lastOpenId) setLastOpenId(selected.invoice.id);
    const kept = selected ? null : invoices.find((invoice) => invoice.id === (selectedParam ?? lastOpenId)) ?? invoices[0] ?? null;
    // The open invoice's latest data: a just-paid row in the list is a snapshot from before the payment
    const selectedInvoice = selected ? invoices.find((invoice) => invoice.id === selected.invoice.id) ?? selected.invoice : kept;
    const docOpen = selectedParam !== null;
    const tabLabel = (id: Tab) => TABS.find((option) => option.id === id)!.label;

    // Clearing a search returns to the tab of the invoice that's open, if it was found in another one
    function changeQuery(next: string) {
        setQuery(next);
        if (!next.trim() && selectedInvoice && selectedInvoice.id === selectedParam && !IN_TAB[tab](selectedInvoice)) setTab(tabOf(selectedInvoice));
    }

    const setParam = useCallback((id: string | null, mode: "push" | "replace") => {
        const url = new URL(window.location.href);
        if (id) url.searchParams.set("invoice", id);
        else url.searchParams.delete("invoice");
        // Next keeps useSearchParams in step with the History API, so this never refetches the page
        if (mode === "push") window.history.pushState(null, "", url);
        else window.history.replaceState(null, "", url);
    }, []);

    // In rem, like the container query, so it moves with the browser's font size setting
    const isWide = () => (workspaceRef.current?.offsetWidth ?? 0) >= SPLIT_REM * parseFloat(getComputedStyle(document.documentElement).fontSize);

    function select(invoice: Invoice) {
        // On phones the invoice is a screen of its own, so the browser's back button returns to the list
        const push = !isWide() && selectedParam === null;
        pushedRef.current = pushedRef.current || push;
        setParam(invoice.id, push ? "push" : "replace");
        const { text } = invoiceState(invoice, locale, today);
        setAnnouncement(`${invoiceRef(invoice.code)} open, ${text.charAt(0).toLowerCase()}${text.slice(1)}`);
    }

    // The list is one stop for Tab: the arrow keys move along it. On wide screens the invoice beside it
    // follows; on phones opening one is a change of screen, so that waits for Enter.
    function moveInList(event: React.KeyboardEvent<HTMLUListElement>) {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-row]")];
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: buttons.length - 1 }[event.key];
        if (at === -1 || next === undefined) return;
        event.preventDefault();
        const button = buttons[Math.min(buttons.length - 1, Math.max(0, next))];
        button.focus();
        if (isWide() && button !== buttons[at]) button.click();
    }

    // How many invoices a tab or search left, once typing pauses. Only a change of tab or search is
    // announced, not a row leaving after a payment
    const shown = rows.length;
    const announcedFor = useRef(`${tab}|${query}`);
    useEffect(() => {
        const key = `${tab}|${query}`;
        if (announcedFor.current === key) return;
        const timer = setTimeout(() => {
            announcedFor.current = key;
            const invoicesWord = (n: number) => `${n} ${n === 1 ? "invoice" : "invoices"}`;
            setAnnouncement(
                shown === 0
                    ? (query ? "No invoices match" : "No invoices here")
                    : !query.trim()
                        ? invoicesWord(shown)
                        : inTabCount === 0
                            ? `Nothing in ${tabLabel(tab)} matches, ${invoicesWord(shown)} in other tabs`
                            : `${invoicesWord(shown)} match`
            );
        }, 400);
        return () => clearTimeout(timer);
    }, [inTabCount, query, shown, tab]);

    // "/" jumps to the search from anywhere on the page that isn't taking text
    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== "/" || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
            const target = event.target as HTMLElement;
            if (target.isContentEditable || target.closest("input, textarea, select, [role=dialog]")) return;
            event.preventDefault();
            searchRef.current?.focus();
        }
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, []);

    function back() {
        if (!isWide()) setReturning(true);
        if (pushedRef.current) {
            pushedRef.current = false;
            window.history.back();
        } else {
            setParam(null, "replace");
        }
    }

    function changeTab(next: Tab) {
        setTab(next);
        if (isWide()) setParam(null, "replace");
    }

    // When the list scrolls on its own (wide screens), keep the open invoice's row in view, e.g. on
    // arriving with ?invoice= for one far down. Scrolls only the list, never the page.
    const selectedId = selected?.invoice.id;
    useEffect(() => {
        const list = listRef.current;
        const row = list?.querySelector<HTMLElement>("[aria-current]");
        if (!list || !row || list.scrollHeight <= list.clientHeight) return;
        const box = list.getBoundingClientRect();
        const rect = row.getBoundingClientRect();
        if (rect.top < box.top || rect.bottom > box.bottom) {
            list.scrollTop += rect.top - box.top - (box.height - rect.height) / 2;
        }
    }, [listRef, selectedId]);

    const prefetch = (id: string) => queryClient.prefetchQuery(invoiceQuery(id));
    const hideWhenReading = docOpen && "@max-split/page:hidden";

    return (
        <div ref={workspaceRef} className="flex min-w-0 flex-col gap-5 @4xl/page:gap-6">
            <p role="status" className="sr-only">{announcement}</p>
            <PageHeader
                title="Invoices"
                className={cn(hideWhenReading)}
                actions={
                    <Button asChild className={headerActionClass}>
                        <Link href="/invoices/new"><PlusIcon aria-hidden />New invoice</Link>
                    </Button>
                }
            />

            {invoices.length > 0 && (
                <MoneyStrip invoices={invoices} paidIds={recentlyPaid.paidIds} locale={locale} currency={currency} today={today} className={cn(hideWhenReading)} />
            )}

            {invoices.length === 0 ? (
                <section className={cn(panelClass, "py-2 @2xl/page:py-2")}>
                    <EmptyState
                        art="invoices"
                        title="No invoices yet"
                        action={
                            <Button asChild className={headerActionClass}>
                                <Link href="/invoices/new"><PlusIcon aria-hidden />New invoice</Link>
                            </Button>
                        }
                    >
                        Bill a project&apos;s fee or its logged time, then send it from here.
                    </EmptyState>
                </section>
            ) : (
                <div className="grid items-start gap-4 @split/page:grid-cols-[minmax(17rem,21.5rem)_minmax(0,1fr)] @split/page:gap-6 @5xl/page:grid-cols-[minmax(19rem,23.75rem)_minmax(0,1fr)]">
                    {/* On wide screens the list column sticks beside the invoice and never runs past the bottom of the
                        window (useFitToViewport): the tabs and search stay put and a long list scrolls inside it.
                        On phones the list is its own screen and the page scrolls. */}
                    <div ref={columnRef} className={cn("flex min-w-0 flex-col gap-2 @split/page:sticky @split/page:top-6 @split/page:max-h-[calc(100dvh-3rem)]", returning && "animate-back", hideWhenReading)} onAnimationEnd={(event) => event.target === event.currentTarget && setReturning(false)}>
                        <Segmented
                            label="Show invoices"
                            value={tab}
                            onChange={changeTab}
                            // shrink-0 here and on the search: in the height-capped column only the list gives up space. Five
                            // tabs share the column, so their padding is tighter than elsewhere. Each grows from its
                            // label's width and never shrinks past it, and none is narrower than a 44px tap
                            className="shrink-0 gap-0.5 overflow-x-auto [scrollbar-width:none] [&_button]:flex-[1_0_auto] [&_button]:justify-center [&_button]:min-w-11 [&_button]:px-2.5"
                            options={TABS.map(({ id, label }) => ({
                                value: id,
                                label: (
                                    <>
                                        {label}
                                        {/* Counts only on the tabs that are work to do, so five tabs fit the column. Settled tabs
                                            need none. A count is always the number of rows in its tab; lime marks Unpaid
                                            only while something in it is overdue */}
                                        {id === "unpaid" && counts.unpaid > 0 && (counts.overdue > 0 ? (
                                            <CountBadge count={counts.unpaid} label={`awaiting payment, ${counts.overdue} overdue`} />
                                        ) : (
                                            <SegmentCount>
                                                <RollingText value={String(counts.unpaid)} />
                                                <span className="sr-only"> awaiting payment</span>
                                            </SegmentCount>
                                        ))}
                                        {id === "send" && counts.send > 0 && (
                                            <SegmentCount>
                                                <RollingText value={String(counts.send)} />
                                                <span className="sr-only">{counts.send === 1 ? " draft" : " drafts"}</span>
                                            </SegmentCount>
                                        )}
                                    </>
                                ),
                            }))}
                        />
                        <div className="relative shrink-0">
                            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                            <Input
                                ref={searchRef}
                                value={query}
                                onChange={(event) => changeQuery(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Escape" && query) {
                                        event.preventDefault();
                                        changeQuery("");
                                    }
                                }}
                                placeholder="Search by client, project or number"
                                aria-label="Search invoices"
                                aria-keyshortcuts="/"
                                className="rounded-control border-transparent bg-card pr-10 pl-10"
                            />
                            {!query && (
                                // Shown only on wider screens with a mouse or trackpad, where there is a keyboard to press it with
                                <kbd aria-hidden className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-mark border border-border px-1.5 font-sans text-meta leading-5 font-semibold text-muted-foreground md:pointer-fine:block">
                                    /
                                </kbd>
                            )}
                            {query && (
                                <button
                                    type="button"
                                    className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-control text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    aria-label="Clear search"
                                    onClick={() => changeQuery("")}
                                >
                                    <XIcon className="size-4" aria-hidden />
                                </button>
                            )}
                        </div>
                        {rows.length === 0 ? (
                            <div className="shrink-0 px-3.5">
                                <EmptyState
                                    size="compact"
                                    art={query ? "search" : "invoices"}
                                    title={query ? "No invoices match" : tab === "send" ? "Nothing to send" : tab === "unpaid" ? "Nothing unpaid" : `No ${tab === "all" ? "" : tab + " "}invoices yet`}
                                >
                                    {query
                                        ? "Try a client name or an invoice number."
                                        : tab === "send"
                                            ? "A new invoice waits here as a draft until you send it."
                                            : tab === "unpaid"
                                                ? "Every invoice you've sent is paid."
                                                : undefined}
                                </EmptyState>
                            </div>
                        ) : (
                            <ul
                                ref={listRef}
                                // Padded by the width of a focus ring and pulled back out, so the scroll edge never clips one
                                className="stagger grid content-start gap-1 @split/page:-m-1 @split/page:min-h-0 @split/page:overflow-y-auto @split/page:overscroll-contain @split/page:p-1 @split/page:[scrollbar-gutter:stable] @split/page:[scrollbar-width:thin]"
                                aria-label="Invoices"
                                aria-describedby="invoice-list-keys"
                                onKeyDown={moveInList}
                            >
                                {query.trim() && inTabCount === 0 && (
                                    <li data-flip="none-here" className="px-3.5 pt-1 pb-2 text-body font-medium text-muted-foreground">
                                        Nothing in {tabLabel(tab)} matches.
                                    </li>
                                )}
                                {rows.map(({ invoice, phase, group }, index) => {
                                    // Matches from other tabs sit under the name of the tab they live in
                                    const heading = group && group !== rows[index - 1]?.group ? tabLabel(group) : null;
                                    const state = invoiceState(invoice, locale, today);
                                    const isSelected = selected?.invoice.id === invoice.id;
                                    // The one row Tab lands on: the open invoice, else the first
                                    const isTabStop = invoice.id === (selected ?? rows[0])?.invoice.id;
                                    const project = projectById.get(invoice.project_id)?.title;
                                    return (
                                        <Fragment key={invoice.id}>
                                            {heading && (
                                                <li data-flip={`group-${group}`} className="px-3.5 pt-4 pb-1 text-meta font-semibold text-muted-foreground">
                                                    {heading}
                                                </li>
                                            )}
                                            <CollapsibleRow flipKey={invoice.id} phase={phase}>
                                                <button
                                                    type="button"
                                                    data-row
                                                    tabIndex={isTabStop ? 0 : -1}
                                                    aria-current={isSelected || undefined}
                                                    onClick={() => select(invoice)}
                                                    onPointerEnter={() => prefetch(invoice.id)}
                                                    onFocus={() => prefetch(invoice.id)}
                                                    className={cn(
                                                        "grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 rounded-card border border-transparent px-3.5 py-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                                                        "hover:bg-card/60",
                                                        // Selected only reads as selected when the document sits beside the list
                                                        isSelected && "@split/page:border-border @split/page:bg-card",
                                                    )}
                                                >
                                                    <span className="truncate text-title font-bold">{clientName(clientById.get(invoice.client_id))}</span>
                                                    <span className={cn("text-right text-title font-bold whitespace-nowrap tabular-nums", invoice.status === "void" && "font-semibold text-muted-foreground line-through decoration-border")}>
                                                        {/* Owed is what's left: a part-paid invoice shows its balance; a void one is struck through */}
                                                        {money(isPartPaid(invoice) ? invoiceBalance(invoice) : Number(invoice.total), invoice.currency || "USD", locale)}
                                                    </span>
                                                    <MetaLine className="text-meta font-medium text-muted-foreground">
                                                        <span className="shrink-0 tabular-nums">{invoiceRef(invoice.code)}</span>
                                                        {project && <span className="truncate">{project}</span>}
                                                    </MetaLine>
                                                    <span className={cn("text-right text-meta font-semibold whitespace-nowrap", phase === "open" ? STATE_TONE_CLASS[state.tone] : "text-primary")}>
                                                        {/* Brief: when it was chased is on the open invoice; here the project keeps the room */}
                                                        {phase === "open" ? state.brief : "Payment recorded"}
                                                    </span>
                                                </button>
                                            </CollapsibleRow>
                                        </Fragment>
                                    );
                                })}
                            </ul>
                        )}
                        <p id="invoice-list-keys" hidden>Use the up and down arrow keys to move between invoices.</p>
                    </div>

                    <section aria-label="Open invoice" className={cn("min-w-0", !docOpen && "@max-split/page:hidden")}>
                        {selectedInvoice ? (
                            <SelectedInvoice
                                key={selectedInvoice.id}
                                invoice={selectedInvoice}
                                client={clientById.get(selectedInvoice.client_id) ?? null}
                                project={projectById.get(selectedInvoice.project_id)?.title}
                                locale={locale}
                                today={today}
                                justPaid={!!recentlyPaid.entries[selectedInvoice.id]}
                                onPaid={() => recentlyPaid.markPaid(selected?.invoice ?? selectedInvoice)}
                                onBack={back}
                            />
                        ) : null}
                    </section>
                </div>
            )}
        </div>
    );
}

function SelectedInvoice({ invoice, client, project, locale, today, justPaid, onPaid, onBack }: {
    invoice: Invoice;
    client: Client | null;
    project?: string;
    locale: string;
    today: string;
    justPaid: boolean;
    onPaid: () => void;
    onBack: () => void;
}) {
    const { data: full } = useQuery(invoiceQuery(invoice.id));
    const { data: profile } = useQuery(profileQuery);
    const { data: user } = useQuery(userQuery);
    const state = invoiceState(invoice, locale, today);
    const stamp = justPaid ? { label: "Paid", tone: "ok" as const } : state.stamp;
    const ready = !!full && profile !== undefined;
    // Fetched on opening: the document fades in over its skeleton. Already in the cache: it is simply there
    const [loaded] = useState(!ready);

    return (
        // Keyed by invoice, so each newly opened invoice arrives; on phones it slides in as a screen of its own
        <div className="animate-open grid gap-3.5">
            <InvoiceActionBar invoice={invoice} state={state} locale={locale} justPaid={justPaid} onPaid={onPaid} onBack={onBack} place="panel" />
            <InvoicePayments invoice={invoice} locale={locale} />
            {ready ? (
                <InvoiceDocument
                    className={loaded ? "animate-fadein" : undefined}
                    locale={locale}
                    stamp={stamp}
                    invoice={{
                        ...full,
                        items: [...full.items].sort((a, b) => a.position - b.position),
                        from: { ...profile, email: user?.email },
                        to: client,
                        project,
                    }}
                />
            ) : (
                <InvoiceDocumentSkeleton />
            )}
        </div>
    );
}
