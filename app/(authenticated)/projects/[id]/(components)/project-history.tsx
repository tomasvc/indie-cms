"use client";

import { useState } from "react";
import { MetaLine, money, panelClass, SectionTitle, shortDate } from "@/components/workroom";
import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import { todayISO } from "@/lib/money";
import type { AppEvent, Project } from "@/types";

const SHOWN = 6;

type Data = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);
const num = (value: unknown) => (value === null || value === undefined || value === "" ? null : Number(value));

/** One change, in a sentence. */
function describe(event: AppEvent, currency: string, locale: string, today: string): string | null {
    const data = event.data as Data;
    const m = (value: unknown) => money(num(value) ?? 0, text(data.currency) ?? currency, locale);
    const day = (value: unknown) => (text(value) ? shortDate(String(value), locale, today) : null);
    switch (event.kind) {
        case "project.fee_changed":
            return `Fee changed from ${m(data.from)} to ${m(data.to)}`;
        case "project.dates_changed": {
            const parts: string[] = [];
            for (const [label, from, to] of [["Start", data.start_from, data.start_to], ["Due date", data.due_from, data.due_to]] as const) {
                if (from === to) continue;
                const a = day(from);
                const b = day(to);
                parts.push(a && b ? `${label} moved from ${a} to ${b}` : b ? `${label} set to ${b}` : `${label} removed`);
            }
            return parts.join("; ") || null;
        }
        case "project.status_changed": {
            const from = PROJECT_STATUS_LABEL[String(data.from) as Project["status"]] ?? String(data.from);
            const to = PROJECT_STATUS_LABEL[String(data.to) as Project["status"]] ?? String(data.to);
            return `Moved from ${from} to ${to}`;
        }
        case "project.written_off":
            return (num(data.to) ?? 0) > 0 ? `Wrote off ${m(data.to)} of the fee` : "Write-off removed";
        default:
            return null;
    }
}

/**
 * What changed on the project and why: the fee, the dates, the status and any write-off, as the
 * database recorded them. The fee agreed at the start stays readable after it changes.
 */
export function ProjectHistory({ project, events, locale }: { project: Project; events: AppEvent[]; locale: string }) {
    const [all, setAll] = useState(false);
    const today = todayISO();
    const currency = project.currency || "USD";
    const rows = events
        .map((event) => ({ event, sentence: describe(event, currency, locale, today), reason: text((event.data as Data).reason) }))
        .filter((row): row is typeof row & { sentence: string } => !!row.sentence);
    if (rows.length === 0) return null;

    const feeChanges = events.filter((event) => event.kind === "project.fee_changed");
    const firstFee = feeChanges.length ? (feeChanges[feeChanges.length - 1].data as Data).from : null;
    const shown = all ? rows : rows.slice(0, SHOWN);

    return (
        <section aria-labelledby="history-title" className={panelClass}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <SectionTitle id="history-title">History</SectionTitle>
                {firstFee !== null && (
                    <p className="text-meta font-medium text-muted-foreground tabular-nums">
                        Agreed at the start: <span className="font-bold text-foreground">{money(num(firstFee) ?? 0, currency, locale)}</span>
                    </p>
                )}
            </div>
            <ol className="mt-1">
                {shown.map(({ event, sentence, reason }) => (
                    <li key={event.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-baseline gap-3 border-t py-3 first:border-t-0">
                        <time dateTime={event.occurred_at} className="text-body font-medium text-muted-foreground">{shortDate(event.occurred_at.slice(0, 10), locale, today)}</time>
                        <div className="min-w-0">
                            <p className="text-body font-semibold">{sentence}</p>
                            {reason && (
                                <MetaLine className="text-meta font-medium text-muted-foreground">
                                    <span className="whitespace-pre-line">{reason}</span>
                                </MetaLine>
                            )}
                        </div>
                    </li>
                ))}
            </ol>
            {rows.length > SHOWN && (
                <button
                    type="button"
                    onClick={() => setAll(!all)}
                    aria-expanded={all}
                    className="-mx-1 mt-1 flex min-h-12 w-full items-center border-t px-1 text-body font-semibold text-muted-foreground hover:text-foreground"
                >
                    {all ? "Show fewer" : `Show all ${rows.length} changes`}
                </button>
            )}
        </section>
    );
}
