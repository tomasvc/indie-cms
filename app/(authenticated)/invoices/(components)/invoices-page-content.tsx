"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { invoiceBalance, isOverdue, isPartPaid } from "@/lib/helpers/invoices";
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
    { id: "chase", label: "To chase" },
    { id: "paid", label: "Paid" },
    { id: "void", label: "Void" },
    { id: "all", label: "All" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const IN_TAB: Record<Tab, (invoice: Invoice) => boolean> = {
    chase: (invoice) => invoice.status === "draft" || invoice.status === "sent",
    paid: (invoice) => invoice.status === "paid",
    void: (invoice) => invoice.status === "void",
    all: () => true,
};

/** To chase: overdue first, then the rest by due date, drafts last. Paid: newest payment first. */
function sortForTab(tab: Tab, invoices: Invoice[], today: string) {
    const rank = (invoice: Invoice) => (isOverdue(invoice, today) ? 0 : invoice.status === "sent" ? 1 : 2);
    const byDate = (key: "due_date" | "issue_date" | "paid_date", direction: 1 | -1) => (a: Invoice, b: Invoice) =>
        direction * (a[key] ?? "").localeCompare(b[key] ?? "");
    const sorted = [...invoices];
    if (tab === "chase") sorted.sort((a, b) => rank(a) - rank(b) || byDate("due_date", 1)(a, b));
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

function InvoicesWorkspace({ invoices, clients, projects, locale, currency }: { invoices: Invoice[]; clients: Client[]; projects: Project[]; locale: string; currency: string }) {
    const today = todayISO();
    const searchParams = useSearchParams();
    const selectedParam = searchParams.get("invoice");
    const queryClient = useQueryClient();
    const recentlyPaid = useRecentlyPaid();
    const [tab, setTab] = useState<Tab>(() => {
        // A link to a settled invoice opens the tab it lives in
        const linked = invoices.find((invoice) => invoice.id === selectedParam);
        return linked && !IN_TAB.chase(linked) ? (linked.status === "void" ? "void" : "paid") : "chase";
    });
    const [query, setQuery] = useState("");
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
        return Object.fromEntries(TABS.map(({ id }) => [id, current.filter(IN_TAB[id]).length])) as Record<Tab, number>;
    }, [invoices, recentlyPaid.entries]);

    // Rows for the tab. A payment recorded here keeps its row in "To chase" for a moment, as it was, then collapses
    const rows = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const snapshots = Object.values(recentlyPaid.entries).map((entry) => entry.invoice);
        const source = tab === "chase"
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
        return sortForTab(tab, source.filter((invoice) => IN_TAB[tab](invoice) && matches(invoice)), today).map((invoice) => {
            const entry = tab === "chase" ? recentlyPaid.entries[invoice.id] : undefined;
            const phase: RowPhase = entry ? (entry.leaving ? "leaving" : "paid") : "open";
            return { invoice, phase };
        });
    }, [clientById, invoices, projectById, query, recentlyPaid.entries, recentlyPaid.paidIds, tab, today]);

    const selectable = rows.filter((row) => row.phase !== "leaving");
    const selected = selectable.find((row) => row.invoice.id === selectedParam) ?? selectable[0] ?? null;
    // The open invoice's latest data: a just-paid row in the list is a snapshot from before the payment
    const selectedInvoice = selected ? invoices.find((invoice) => invoice.id === selected.invoice.id) ?? selected.invoice : null;
    const docOpen = selectedParam !== null;

    const setParam = useCallback((id: string | null, mode: "push" | "replace") => {
        const url = new URL(window.location.href);
        if (id) url.searchParams.set("invoice", id);
        else url.searchParams.delete("invoice");
        // Next keeps useSearchParams in step with the History API, so this never refetches the page
        if (mode === "push") window.history.pushState(null, "", url);
        else window.history.replaceState(null, "", url);
    }, []);

    const isWide = () => (workspaceRef.current?.offsetWidth ?? 0) >= 1024;

    function select(id: string) {
        // On phones the invoice is a screen of its own, so the browser's back button returns to the list
        const push = !isWide() && selectedParam === null;
        pushedRef.current = pushedRef.current || push;
        setParam(id, push ? "push" : "replace");
    }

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
    const hideWhenReading = docOpen && "@max-5xl/page:hidden";

    return (
        <div ref={workspaceRef} className="flex min-w-0 flex-col gap-5 animate-fadein @4xl/page:gap-6">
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
                <div className="grid items-start gap-4 @5xl/page:grid-cols-[minmax(19rem,23.75rem)_minmax(0,1fr)] @5xl/page:gap-6">
                    {/* On wide screens the list column sticks beside the invoice and never runs past the bottom of the
                        window (useFitToViewport): the tabs and search stay put and a long list scrolls inside it.
                        On phones the list is its own screen and the page scrolls. */}
                    <div ref={columnRef} className={cn("flex min-w-0 flex-col gap-2 @5xl/page:sticky @5xl/page:top-6 @5xl/page:max-h-[calc(100dvh-3rem)]", returning && "animate-back", hideWhenReading)} onAnimationEnd={(event) => event.target === event.currentTarget && setReturning(false)}>
                        <Segmented
                            label="Show invoices"
                            value={tab}
                            onChange={changeTab}
                            // shrink-0 here and on the search: in the height-capped column only the list gives up space
                            className="shrink-0 overflow-x-auto [scrollbar-width:none] [&_button]:flex-1 [&_button]:justify-center"
                            options={TABS.map(({ id, label }) => ({
                                value: id,
                                label: (
                                    <>
                                        {label}
                                        {id === "chase"
                                            ? counts.chase > 0 && <CountBadge count={counts.chase} label={counts.chase === 1 ? "invoice" : "invoices"} />
                                            : <SegmentCount><RollingText value={String(counts[id])} /></SegmentCount>}
                                    </>
                                ),
                            }))}
                        />
                        <div className="relative shrink-0">
                            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                            <Input
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search by client, project or number"
                                aria-label="Search invoices"
                                className="rounded-control border-transparent bg-card pr-10 pl-10"
                            />
                            {query && (
                                <button
                                    type="button"
                                    className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-control text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    aria-label="Clear search"
                                    onClick={() => setQuery("")}
                                >
                                    <XIcon className="size-4" aria-hidden />
                                </button>
                            )}
                        </div>
                        {rows.length === 0 ? (
                            <div className="shrink-0 px-3.5" aria-live="polite">
                                <EmptyState
                                    size="compact"
                                    art={query ? "search" : "invoices"}
                                    title={query ? "No invoices match" : tab === "chase" ? "Nothing to chase" : `No ${tab === "all" ? "" : tab + " "}invoices yet`}
                                >
                                    {query ? "Try a client name or an invoice number." : tab === "chase" ? "Every invoice you've sent is paid." : undefined}
                                </EmptyState>
                            </div>
                        ) : (
                            <ul
                                ref={listRef}
                                // Padded by the width of a focus ring and pulled back out, so the scroll edge never clips one
                                className="stagger grid content-start gap-1 @5xl/page:-m-1 @5xl/page:min-h-0 @5xl/page:overflow-y-auto @5xl/page:overscroll-contain @5xl/page:p-1 @5xl/page:[scrollbar-gutter:stable] @5xl/page:[scrollbar-width:thin]"
                                aria-label="Invoices"
                            >
                                {rows.map(({ invoice, phase }) => {
                                    const state = invoiceState(invoice, locale, today);
                                    const isSelected = selected?.invoice.id === invoice.id;
                                    const project = projectById.get(invoice.project_id)?.title;
                                    return (
                                        <CollapsibleRow key={invoice.id} flipKey={invoice.id} phase={phase}>
                                            <button
                                                type="button"
                                                aria-current={isSelected || undefined}
                                                onClick={() => select(invoice.id)}
                                                onPointerEnter={() => prefetch(invoice.id)}
                                                onFocus={() => prefetch(invoice.id)}
                                                className={cn(
                                                    "grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 rounded-card border border-transparent px-3.5 py-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                                                    "hover:bg-card/60",
                                                    // Selected only reads as selected when the document sits beside the list
                                                    isSelected && "@5xl/page:border-border @5xl/page:bg-card",
                                                )}
                                            >
                                                <span className="truncate text-title font-bold">{clientName(clientById.get(invoice.client_id))}</span>
                                                <span className={cn("text-right text-title font-bold whitespace-nowrap tabular-nums", invoice.status === "void" && "font-semibold text-muted-foreground line-through decoration-border")}>
                                                    {/* Owed is what's left: a part-paid invoice shows its balance; a void one is struck through */}
                                                    {money(isPartPaid(invoice) ? invoiceBalance(invoice) : Number(invoice.total), invoice.currency || "USD", locale)}
                                                </span>
                                                <MetaLine className="text-meta font-medium text-muted-foreground">
                                                    <span className="shrink-0 tabular-nums">INV-{invoice.code}</span>
                                                    {project && <span className="truncate">{project}</span>}
                                                </MetaLine>
                                                <span className={cn("text-right text-meta font-semibold whitespace-nowrap", phase === "open" ? STATE_TONE_CLASS[state.tone] : "text-primary")}>
                                                    {/* Brief: when it was chased is on the open invoice; here the project keeps the room */}
                                                    {phase === "open" ? state.brief : "Payment recorded"}
                                                </span>
                                            </button>
                                        </CollapsibleRow>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <div className={cn("min-w-0", !docOpen && "@max-5xl/page:hidden")} aria-live="polite">
                        {selectedInvoice ? (
                            <SelectedInvoice
                                key={selectedInvoice.id}
                                invoice={selectedInvoice}
                                client={clientById.get(selectedInvoice.client_id) ?? null}
                                project={projectById.get(selectedInvoice.project_id)?.title}
                                locale={locale}
                                today={today}
                                justPaid={!!recentlyPaid.entries[selectedInvoice.id]}
                                onPaid={() => recentlyPaid.markPaid(selected!.invoice)}
                                onBack={back}
                            />
                        ) : (
                            <p className="hidden rounded-panel bg-card px-[26px] py-10 text-body font-medium text-muted-foreground @5xl/page:block">
                                Pick an invoice to open it here.
                            </p>
                        )}
                    </div>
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
