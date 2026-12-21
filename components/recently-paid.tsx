"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon } from "lucide-react";
import type { Invoice } from "@/types";

/** How long a just-paid row stays on screen showing "Paid" before it collapses. */
const HOLD_MS = 1600;
const EXIT_MS = 250;

export type RowPhase = "open" | "paid" | "leaving";

type Entry = { invoice: Invoice; leaving: boolean };

export type RecentlyPaid = {
    /** Invoices just paid from this screen that are still being shown, as they were before payment. */
    entries: Record<string, Entry>;
    /** Every invoice paid from this screen this visit, so a slow refetch can't bring one back as unpaid. */
    paidIds: ReadonlySet<string>;
    markPaid: (invoice: Invoice) => void;
};

/**
 * Keeps invoices paid from a list on screen for a moment in a "Paid" state, then collapses them.
 * Without it the row would sit unchanged until the refetch, then vanish without a word.
 */
export function useRecentlyPaid(): RecentlyPaid {
    const [entries, setEntries] = useState<Record<string, Entry>>({});
    const [paidIds, setPaidIds] = useState<ReadonlySet<string>>(() => new Set());
    const timers = useRef<number[]>([]);

    useEffect(() => {
        const pending = timers.current;
        return () => pending.forEach((timer) => window.clearTimeout(timer));
    }, []);

    const markPaid = useCallback((invoice: Invoice) => {
        const id = invoice.id;
        setEntries((current) => ({ ...current, [id]: { invoice, leaving: false } }));
        setPaidIds((current) => new Set(current).add(id));
        timers.current.push(
            window.setTimeout(() => {
                setEntries((current) => (current[id] ? { ...current, [id]: { ...current[id], leaving: true } } : current));
            }, HOLD_MS),
            window.setTimeout(() => {
                setEntries((current) => {
                    const next = { ...current };
                    delete next[id];
                    return next;
                });
            }, HOLD_MS + EXIT_MS)
        );
    }, []);

    return { entries, paidIds, markPaid };
}

/**
 * Merges just-paid invoices back into a list at their original place.
 * `belongs` says whether an invoice was in this list before it was paid.
 */
export function withRecentlyPaid(
    invoices: Invoice[],
    recentlyPaid: RecentlyPaid,
    belongs: (invoice: Invoice) => boolean
): Array<{ invoice: Invoice; phase: RowPhase }> {
    const live = invoices
        .filter((invoice) => !recentlyPaid.paidIds.has(invoice.id))
        .map((invoice) => ({ invoice, phase: "open" as RowPhase }));
    const paid = Object.values(recentlyPaid.entries)
        .filter((entry) => belongs(entry.invoice))
        .map((entry) => ({ invoice: entry.invoice, phase: (entry.leaving ? "leaving" : "paid") as RowPhase }));
    return [...live, ...paid].sort((a, b) => (a.invoice.due_date ?? "").localeCompare(b.invoice.due_date ?? ""));
}

/**
 * A list row that collapses its height when leaving, so the rows below slide up instead of jumping.
 * `passThroughClass` lets the list's column grid reach the row through both wrappers (subgrid).
 */
export function CollapsibleRow({ phase, flipKey, className, passThroughClass, children }: {
    phase: RowPhase;
    /** Set when the list animates reorders with useFlip. */
    flipKey?: string;
    className?: string;
    passThroughClass?: string;
    children: React.ReactNode;
}) {
    const leaving = phase === "leaving";
    return (
        <li
            data-flip={flipKey}
            className={`grid transition-[grid-template-rows,opacity] duration-[250ms] ease-leave motion-reduce:transition-none ${passThroughClass ?? ""}`}
            style={{ gridTemplateRows: leaving ? "0fr" : "1fr", opacity: leaving ? 0 : 1 }}
            aria-hidden={leaving || undefined}
        >
            {/* Clip only while collapsing, so focus rings at the row's edges stay visible */}
            <div className={`${leaving ? "min-h-0 overflow-hidden" : "min-h-0"} ${passThroughClass ?? ""}`}>
                <div className={className}>{children}</div>
            </div>
        </li>
    );
}

/** Takes the place of the "Record payment" button once an invoice is paid. */
export function PaidLabel({ className }: { className?: string }) {
    return (
        <span className={`animate-settle inline-flex h-11 w-[9.5rem] items-center justify-center gap-1.5 text-body font-semibold text-primary @4xl/page:h-10 ${className ?? ""}`}>
            <CheckIcon className="animate-check size-4" strokeWidth={2.5} aria-hidden />
            Paid
        </span>
    );
}
