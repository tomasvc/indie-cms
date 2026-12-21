"use client";

import { useId, useState } from "react";
import Link from "next/link";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getActiveProjects } from "@/lib/dashboard/workload";
import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import { readSchedule } from "@/lib/helpers/milestones";
import { todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";
import { ProjectMark } from "@/components/project-mark";
import { FoldToggle, ProgressCells, SectionTitle, clientName as shortClientName, MetaLine } from "@/components/workroom";
import { EmptyState } from "@/components/empty-state";

/**
 * Projects in progress or in review, each with its client and a continuous progress bar.
 * The whole row opens the project.
 */
export function ActiveProjects({ data, className }: { data: DashboardCoreData; className?: string }) {
    const [open, setOpen] = useState(false);
    const listId = useId();
    const clientById = new Map(data.clients.map((client) => [client.id, client]));
    const clientName = (project: Project) => {
        const client = project.client_id ? clientById.get(project.client_id) : undefined;
        return client ? shortClientName(client) : null;
    };
    const items = getActiveProjects(data.projects as Project[]);
    const today = todayISO();
    // The project page's own verdict: when the schedule says something is wrong, it says so here too
    const lateVerdict = (project: Project) => {
        const { verdict } = readSchedule({
            today,
            start: project.start_date?.slice(0, 10) ?? null,
            due: project.due_date?.slice(0, 10) ?? null,
            completed: project.status === "completed",
            progress: project.progress ?? null,
            milestones: data.milestones.filter((milestone) => milestone.project_id === project.id),
            tasks: data.tasks.filter((task) => task.project_id === project.id),
            invoices: data.invoices.filter((invoice) => invoice.project_id === project.id),
        });
        return verdict?.tone === "late" ? verdict.label : null;
    };
    const activeCount = data.projects.filter((project) => project.status === "active" || project.status === "review").length;

    return (
        <section aria-labelledby="projects-title" className={cn("@container", className)}>
            {/* Where the rows take their wide layout, the header shares their columns, so Progress heads the bars */}
            <div className="relative flex min-h-11 items-center justify-between gap-3 @4xl/page:mb-1 @4xl/page:min-h-0 @4xl/page:@xl:grid @4xl/page:@xl:items-baseline @4xl/page:@xl:grid-cols-[40px_minmax(0,1.2fr)_9rem_minmax(6rem,1fr)_3rem] @4xl/page:@xl:gap-x-3">
                <SectionTitle id="projects-title" className="@4xl/page:@xl:col-span-3">Active projects</SectionTitle>
                {items.length > 0 && <span className="hidden text-body font-medium text-muted-foreground @4xl/page:@xl:col-span-2 @4xl/page:@xl:block" aria-hidden>Progress</span>}
                <FoldToggle
                    open={open}
                    onToggle={() => setOpen((value) => !value)}
                    controls={listId}
                    label="active projects"
                    summary={activeCount}
                />
            </div>

            <div id={listId} className={cn(!open && "hidden @4xl/page:block")}>
                {items.length === 0 ? (
                    <EmptyState size="compact" art="projects" title="No active projects">Projects you&apos;re working on or have in review show up here.</EmptyState>
                ) : (
                    <ul className="divide-y">
                        {items.map((project) => {
                            if (project.id === "others") {
                                const count = "count" in project ? project.count : 0;
                                return (
                                    <li key="others" className="py-3">
                                        <Link href="/projects" className="inline-flex min-h-11 items-center rounded-sm text-body font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                                            {count} more active {count === 1 ? "project" : "projects"}
                                        </Link>
                                    </li>
                                );
                            }
                            const client = clientName(project);
                            // A late verdict takes the status's place, in Rust: "At risk" says more than "Active"
                            const late = lateVerdict(project);
                            const status = late ?? PROJECT_STATUS_LABEL[project.status] ?? project.status;
                            return (
                                <li key={project.id}>
                                    <Link
                                        href={`/projects/${project.id}`}
                                        className="group -mx-2 grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1.5 rounded-row px-2 py-3.5 transition-colors duration-150 hover:bg-muted/60 active:bg-muted/60 active:duration-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none @xl:grid-cols-[40px_minmax(0,1.2fr)_9rem_minmax(6rem,1fr)_3rem] @xl:gap-x-3"
                                    >
                                        <ProjectMark title={project.title} color={project.color} className="row-span-2 size-10 self-center rounded-control text-meta @xl:row-span-1" />
                                        <span className="row-span-2 min-w-0 @xl:row-span-1">
                                            {/* dir="auto": a right-to-left title truncates at its own end, not its start */}
                                            <span dir="auto" className="block truncate text-left text-title leading-snug font-bold underline-offset-4 group-hover:underline">{project.title}</span>
                                            <MetaLine className="text-meta font-medium text-muted-foreground">
                                                {/* A long name keeps a few letters rather than shrinking to nothing beside the status */}
                                                <span className={cn("truncate", (client ?? "No client").length > 6 && "min-w-[6ch]")}><bdi>{client ?? "No client"}</bdi></span>
                                                {!late && <span className="shrink-0 whitespace-nowrap @xl:hidden">{status}</span>}
                                            </MetaLine>
                                            {/* A late verdict ("38 days past due") is too long to share the client's line */}
                                            {late && <span className="block text-meta font-semibold text-wr-late @xl:hidden">{late}</span>}
                                        </span>
                                        <span className={cn("hidden text-body font-medium whitespace-nowrap text-muted-foreground @xl:block", late && "font-semibold text-wr-late")}>{status}</span>
                                        <ProgressCells
                                            title={project.title}
                                            progress={project.progress ?? null}
                                            barClassName="col-start-3 row-start-2 w-[76px] self-start justify-self-end text-right @xl:col-start-auto @xl:row-start-auto @xl:w-full @xl:self-center @xl:text-left"
                                            figureClassName="col-start-3 row-start-1 self-end @xl:col-start-auto @xl:row-start-auto @xl:self-center"
                                        />
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </section>
    );
}
