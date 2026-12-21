"use client";

import Link from "next/link";
import { useFlip } from "@/hooks/use-flip";
import { ProjectMark } from "@/components/project-mark";
import { MetaLine, money, panelClass, ProgressCells, projectDateLine } from "@/components/workroom";
import { Project } from "@/types";
import { cn } from "@/lib/utils";
import { todayISO } from "@/lib/money";
import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import { EmptyState } from "@/components/empty-state";

interface ProjectsListProps {
    /** Already filtered and sorted by status. */
    projects: Project[];
    clientNames: Record<string, string>;
    locale: string;
    /** Show a heading above each status group. */
    grouped: boolean;
    /** Every project before filtering, to tell "none yet" from "none match". */
    total: number;
}

/** One panel for the page: status groups are sub-headings inside it, divided by rules, not panels of their own. */
export function ProjectsList({ projects, clientNames, locale, grouped, total }: ProjectsListProps) {
    if (projects.length === 0) {
        return (
            <div className={cn(panelClass, "py-2 @2xl/page:py-2")}>
                {total === 0 ? (
                    <EmptyState art="projects" title="No projects yet">
                        Start one with New project. It asks only for what you know on day one.
                    </EmptyState>
                ) : (
                    <EmptyState art="search" title="No projects match">
                        Try another status, or a shorter search.
                    </EmptyState>
                )}
            </div>
        );
    }

    const groups = grouped
        ? projects.reduce<Array<{ status: Project["status"]; projects: Project[] }>>((acc, project) => {
            const last = acc[acc.length - 1];
            if (last?.status === project.status) last.projects.push(project);
            else acc.push({ status: project.status, projects: [project] });
            return acc;
        }, [])
        : [{ status: null, projects }];

    return (
        <div className={panelClass}>
            {groups.map((group, index) => (
                <section
                    key={group.status ?? "all"}
                    aria-labelledby={group.status ? `status-${group.status}` : undefined}
                    aria-label={group.status ? undefined : "Projects"}
                    className={cn(index > 0 && "mt-3 border-t pt-5")}
                >
                    {group.status && (
                        <h2 id={`status-${group.status}`} className="mb-1 flex items-center gap-2.5 text-lead font-bold tracking-[-0.01em]">
                            {PROJECT_STATUS_LABEL[group.status]}
                            <span className="text-title font-bold text-muted-foreground tabular-nums">{group.projects.length}</span>
                        </h2>
                    )}
                    <ProjectRows projects={group.projects} clientNames={clientNames} locale={locale} showStatus={!grouped} />
                </section>
            ))}
        </div>
    );
}

/** Rows that close up or move when a search or status filter changes, rather than jumping. */
function ProjectRows({ projects, clientNames, locale, showStatus }: { projects: Project[]; clientNames: Record<string, string>; locale: string; showStatus: boolean }) {
    const listRef = useFlip<HTMLUListElement>();
    return (
        <ul ref={listRef} className="stagger divide-y">
            {projects.map((project) => (
                <li key={project.id} data-flip={project.id}>
                    <ProjectRow project={project} clientName={clientNames[project.client_id ?? ""]} locale={locale} showStatus={showStatus} />
                </li>
            ))}
        </ul>
    );
}

function ProjectRow({ project, clientName, locale, showStatus }: { project: Project; clientName?: string; locale: string; showStatus: boolean }) {
    const today = todayISO();
    const dateLine = projectDateLine(project, locale, today);
    const fee = Number(project.value ?? 0);
    return (
        <Link
            href={`/projects/${project.id}`}
            className="group -mx-2 grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1.5 rounded-row px-2 py-3.5 transition-colors duration-150 hover:bg-muted/60 active:bg-muted/60 active:duration-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none @2xl:grid-cols-[40px_minmax(0,1.4fr)_7rem_6.5rem_minmax(6rem,1fr)_3rem] @2xl:gap-x-3"
        >
            <ProjectMark title={project.title} color={project.color} className="row-span-2 size-10 self-center rounded-control text-meta @2xl:row-span-1" />
            <span className="row-span-2 min-w-0 @2xl:row-span-1">
                <span className="block truncate text-title leading-snug font-bold underline-offset-4 group-hover:underline">{project.title}</span>
                {/* The client name may truncate; the date never does */}
                <MetaLine className="text-meta font-medium text-muted-foreground">
                    <span className="truncate">{clientName ?? "No client"}</span>
                    {showStatus && <span className="shrink-0 whitespace-nowrap">{PROJECT_STATUS_LABEL[project.status] ?? project.status}</span>}
                    <span className={cn("shrink-0 whitespace-nowrap @2xl:hidden", dateLine.late && "text-wr-late")}>{dateLine.text}</span>
                </MetaLine>
            </span>
            <span className={cn("hidden text-body font-medium whitespace-nowrap @2xl:block", dateLine.late ? "text-wr-late" : "text-muted-foreground")}>
                {dateLine.text}
            </span>
            <span className="hidden text-right text-body font-semibold whitespace-nowrap tabular-nums @2xl:block">
                {fee > 0 ? money(fee, project.currency || "USD", locale) : "—"}
            </span>
            <ProgressCells
                title={project.title}
                progress={project.progress}
                barClassName="col-start-3 row-start-2 w-[76px] self-start justify-self-end text-right @2xl:col-start-auto @2xl:row-start-auto @2xl:w-full @2xl:self-center @2xl:text-left"
                figureClassName="col-start-3 row-start-1 self-end @2xl:col-start-auto @2xl:row-start-auto @2xl:self-center"
            />
        </Link>
    );
}
