import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getUpcomingDeadlines } from "@/lib/dashboard/workload";
import { daysBetween, todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Task } from "@/types";
import { SectionTitle, shortDate } from "./workroom";

const VISIBLE = 5;

/** Task deadlines in the next 14 days, set on the paper ground with a date pill per task. */
export function UpcomingDeadlines({ data, locale, className }: { data: DashboardCoreData; locale: string; className?: string }) {
    const today = todayISO();
    const projectTitle = new Map(data.projects.map((project) => [project.id, project.title]));
    const deadlines = getUpcomingDeadlines(data.tasks as unknown as Task[], today);
    const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    const pill = (dueDate: string) => {
        const days = daysBetween(dueDate, today);
        if (days > 1) return shortDate(dueDate, locale, today);
        const word = relative.format(days, "day");
        return word.charAt(0).toLocaleUpperCase(locale) + word.slice(1);
    };
    const hidden = deadlines.length - VISIBLE;

    return (
        <section aria-labelledby="deadlines-title" className={cn("@container", className)}>
            <div className="mb-2 flex items-baseline justify-between gap-3">
                <SectionTitle id="deadlines-title">Task deadlines</SectionTitle>
                <span className="text-[14px] font-medium text-muted-foreground">Next 14 days</span>
            </div>

            {deadlines.length === 0 ? (
                <p className="py-3 text-[14px] font-medium text-muted-foreground">No task deadlines in the next 14 days.</p>
            ) : (
                <ul>
                    {deadlines.slice(0, VISIBLE).map((task) => {
                        const project = projectTitle.get(task.project_id) ?? "Project";
                        const when = pill(task.due_date);
                        return (
                            <li key={task.id}>
                                <Link
                                    href={task.project_id ? `/projects/${task.project_id}?tab=tasks` : "/projects"}
                                    aria-label={`${task.title}, ${project}, due ${when}`}
                                    className="group -mx-2 grid grid-cols-[4.75rem_minmax(0,1fr)_18px] items-center gap-3 rounded-[14px] px-2 py-2 transition-colors hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                                >
                                    <span className="grid h-11 place-items-center rounded-[12px] border bg-card text-[14px] font-bold tabular-nums">{when}</span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-[16px] leading-snug font-bold">{task.title}</span>
                                        <span className="block truncate text-[13px] font-medium text-muted-foreground">{project}</span>
                                    </span>
                                    <ArrowUpRightIcon className="size-[18px] text-muted-foreground group-hover:text-foreground" aria-hidden />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
            {hidden > 0 && (
                <p className="mt-1 text-[13px] font-medium text-muted-foreground">
                    {hidden} more due by {shortDate(deadlines[deadlines.length - 1].due_date, locale, today)}
                </p>
            )}
        </section>
    );
}
