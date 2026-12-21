"use client";

import { useId, useState } from "react";
import Link from "next/link";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { upcomingDeadlines } from "@/lib/helpers/attention";
import { FlagTriangleRightIcon } from "lucide-react";
import { daysBetween, todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import { FoldToggle, MetaLine, SectionTitle, shortDate } from "@/components/workroom";
import { EmptyState } from "@/components/empty-state";

const VISIBLE = 5;

/** Task and milestone deadlines in the next 14 days, set on the paper ground with a date pill each. */
export function UpcomingDeadlines({ data, locale, className }: { data: DashboardCoreData; locale: string; className?: string }) {
    const today = todayISO();
    const projectTitle = new Map(data.projects.map((project) => [project.id, project.title]));
    const deadlines = upcomingDeadlines(data.tasks, data.milestones, today, data.projects);
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    const pill = (dueDate: string) => {
        const days = daysBetween(dueDate, today);
        if (days > 1) return shortDate(dueDate, locale, today);
        const word = relative.format(days, "day");
        return word.charAt(0).toLocaleUpperCase(locale) + word.slice(1);
    };
    const hidden = deadlines.length - VISIBLE;
    const [open, setOpen] = useState(false);
    const listId = useId();
    const folds = deadlines.length > 0;

    return (
        <section aria-labelledby="deadlines-title" className={cn("@container", className)}>
            <div className="relative flex min-h-11 items-center justify-between gap-3 @4xl/page:mb-2 @4xl/page:min-h-0 @4xl/page:items-baseline">
                <SectionTitle id="deadlines-title">Deadlines</SectionTitle>
                <span className={cn("text-body font-medium text-muted-foreground", folds && "hidden @4xl/page:inline")}>Next 14 days</span>
                {folds && (
                    <FoldToggle
                        open={open}
                        onToggle={() => setOpen((value) => !value)}
                        controls={listId}
                        label="deadlines"
                        summary={deadlines.length}
                    />
                )}
            </div>

            <div id={listId} className={cn(folds && !open && "hidden @4xl/page:block")}>

            {deadlines.length === 0 ? (
                <EmptyState size="compact" art="deadlines" title="A clear fortnight">No tasks or milestones due in the next 14 days.</EmptyState>
            ) : (
                <ul>
                    {deadlines.slice(0, VISIBLE).map((item) => {
                        const project = projectTitle.get(item.project_id) ?? "Project";
                        const when = pill(item.due_date);
                        const milestone = item.kind === "milestone";
                        return (
                            <li key={`${item.kind}-${item.id}`}>
                                <Link
                                    href={item.project_id ? `/projects/${item.project_id}${milestone ? "" : "?tab=tasks"}` : "/projects"}
                                    aria-label={`${milestone ? "Milestone " : ""}${item.title}, ${project}, due ${when}`}
                                    className="group -mx-2 grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-3 rounded-row px-2 py-2 transition-colors hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                                >
                                    <span className="grid h-11 place-items-center rounded-control border bg-card text-body font-bold tabular-nums">{when}</span>
                                    <span className="min-w-0">
                                        <span dir="auto" className="block truncate text-left text-title leading-snug font-bold">{item.title}</span>
                                        <MetaLine className="text-meta font-medium text-muted-foreground">
                                            {milestone && (
                                                <span className="shrink-0 font-semibold text-foreground">
                                                    {/* Inline, centred on the capitals (half the cap height less half its 14px) */}
                                                    <FlagTriangleRightIcon className="mr-1 inline-block size-3.5 align-[calc(0.5cap-7px)] text-primary" aria-hidden />Milestone
                                                </span>
                                            )}
                                            <span className="truncate"><bdi>{project}</bdi></span>
                                        </MetaLine>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
            {hidden > 0 && (
                <p className="mt-1 text-meta font-medium text-muted-foreground">
                    {hidden} more due by {shortDate(deadlines[deadlines.length - 1].due_date, locale, today)}
                </p>
            )}
            </div>
        </section>
    );
}
