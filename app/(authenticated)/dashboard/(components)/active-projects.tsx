"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getActiveProjects } from "@/lib/dashboard/workload";
import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";
import { FoldToggle, SectionTitle, clientName as shortClientName, initials } from "./workroom";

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
    const activeCount = data.projects.filter((project) => project.status === "active" || project.status === "review").length;

    return (
        <section aria-labelledby="projects-title" className={cn("@container", className)}>
            <div className="flex min-h-11 items-center justify-between gap-3 @4xl/dash:mb-1 @4xl/dash:min-h-0">
                <SectionTitle id="projects-title">Active projects</SectionTitle>
                <span className="hidden pr-8 text-[14px] font-medium text-muted-foreground @xl:block" aria-hidden>Progress</span>
                <FoldToggle
                    open={open}
                    onToggle={() => setOpen((value) => !value)}
                    controls={listId}
                    label="active projects"
                    summary={activeCount}
                />
            </div>

            <div id={listId} className={cn(!open && "hidden @4xl/dash:block")}>
                {items.length === 0 ? (
                    <p className="py-4 text-[14px] font-medium text-muted-foreground">
                        Projects you&apos;re working on or have in review show up here.
                    </p>
                ) : (
                    <ul className="divide-y">
                        {items.map((project) => {
                            if (project.id === "others") {
                                const count = "count" in project ? project.count : 0;
                                return (
                                    <li key="others" className="py-3">
                                        <Link href="/projects" className="inline-flex min-h-11 items-center rounded-sm text-[14px] font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                                            {count} more active {count === 1 ? "project" : "projects"}
                                        </Link>
                                    </li>
                                );
                            }
                            const progress = Math.round(project.progress ?? 0);
                            const client = clientName(project);
                            const status = PROJECT_STATUS_LABEL[project.status] ?? project.status;
                            return (
                                <li key={project.id}>
                                    <Link
                                        href={`/projects/${project.id}`}
                                        className="group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1.5 rounded-[12px] py-3.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none @xl:grid-cols-[40px_minmax(0,1.2fr)_6.5rem_minmax(6rem,1fr)_3rem_20px] @xl:gap-x-3"
                                    >
                                        <span className="row-span-2 grid size-10 place-items-center rounded-[12px] bg-wr-avatar text-[13px] font-extrabold @xl:row-span-1" aria-hidden>
                                            {initials(client ?? project.title)}
                                        </span>
                                        <span className="row-span-2 min-w-0 @xl:row-span-1">
                                            <span className="block truncate text-[16px] leading-snug font-bold underline-offset-4 group-hover:underline">{project.title}</span>
                                            <span className="block truncate text-[13px] font-medium text-muted-foreground">
                                                {client ?? "No client"}
                                                <span className="@xl:hidden"> · {status}</span>
                                            </span>
                                        </span>
                                        <span className="hidden text-[14px] font-medium text-muted-foreground @xl:block">{status}</span>
                                        <span
                                            role="progressbar"
                                            aria-valuemin={0}
                                            aria-valuemax={100}
                                            aria-valuenow={progress}
                                            aria-label={`${project.title} progress`}
                                            className="col-start-3 row-start-2 h-2 w-[76px] self-start justify-self-end overflow-hidden rounded-full bg-border @xl:col-start-auto @xl:row-start-auto @xl:w-full @xl:self-center"
                                        >
                                            <span className="block h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
                                        </span>
                                        <span className="col-start-3 row-start-1 self-end text-right text-[14px] font-bold tabular-nums @xl:col-start-auto @xl:row-start-auto @xl:self-center">
                                            {progress}%
                                        </span>
                                        <ArrowUpRightIcon className="hidden size-[18px] justify-self-end text-muted-foreground group-hover:text-foreground @xl:block" aria-hidden />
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
