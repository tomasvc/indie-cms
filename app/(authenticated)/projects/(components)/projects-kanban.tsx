"use client";

import { DialogExit } from "@/components/dialog-exit";
import { useEffect, useRef, useState } from "react";
import {
    DndContext,
    DragOverlay,
    MouseSensor,
    TouchSensor,
    KeyboardSensor,
    useSensor,
    useSensors,
    pointerWithin,
    rectIntersection,
    type CollisionDetection,
    type DragEndEvent,
    type DragStartEvent,
} from "@dnd-kit/core";
import { createPortal } from "react-dom";
import { Project, ProjectStatus } from "@/types";
import { KanbanColumn } from "./kanban/projects-kanban-column";
import { KanbanCard } from "./kanban/projects-kanban-card";
import { KanbanCardOverlay } from "./kanban/projects-kanban-card-overlay";
import type { ActionState } from "@/lib/forms/action-state";
import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import { CloseProjectDialogLoader } from "../[id]/(components)/close-project-dialog";

const KANBAN_COLUMNS = [
    { id: "proposal", label: PROJECT_STATUS_LABEL.proposal },
    { id: "active", label: PROJECT_STATUS_LABEL.active },
    { id: "review", label: PROJECT_STATUS_LABEL.review },
    { id: "completed", label: PROJECT_STATUS_LABEL.completed },
    { id: "archived", label: PROJECT_STATUS_LABEL.archived },
] as const;

/**
 * The column under the pointer wins. Only when the pointer is between columns (or a keyboard is
 * moving the card) does the column the card overlaps most decide.
 */
const columnUnderPointer: CollisionDetection = (args) => {
    const hits = pointerWithin(args);
    return hits.length > 0 ? hits : rectIntersection(args);
};

export type KanbanStatus = (typeof KANBAN_COLUMNS)[number]["id"];
const KNOWN_STATUSES: Set<string> = new Set(KANBAN_COLUMNS.map((c) => c.id));

interface ProjectsKanbanProps {
    projects: Project[];
    clientNames: Record<string, string>;
    locale: string;
    /** When false the Archived column shrinks to a drop target. */
    showArchived: boolean;
    onStatusChange?: (projectId: string, newStatus: string) => Promise<ActionState>;
}

export function ProjectsKanban({ projects, clientNames, locale, showArchived, onStatusChange }: ProjectsKanbanProps) {
    const [localProjects, setLocalProjects] = useState<Project[]>(projects);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [overlayWidth, setOverlayWidth] = useState<number | null>(null);
    const [moveError, setMoveError] = useState<string | null>(null);
    // Dropping a card on Completed opens the closing checklist; the card moves once it's confirmed
    const [closing, setClosing] = useState<Project | null>(null);
    const savingIds = useRef(new Set<string>());

    useEffect(() => {
        setLocalProjects((current) => {
            if (savingIds.current.size === 0) return projects;
            return projects.map((project) =>
                savingIds.current.has(project.id)
                    ? current.find((item) => item.id === project.id) ?? project
                    : project
            );
        });
    }, [projects]);

    const columnsWithProjects = KANBAN_COLUMNS.map((col) => ({
        ...col,
        projects: localProjects.filter((p) => p.status === col.id),
    }));
    const otherProjects = localProjects.filter((p) => !KNOWN_STATUSES.has(p.status));
    const activeProject = activeId ? localProjects.find((p) => p.id === activeId) : null;
    const titleOf = (id: string | number) => localProjects.find((p) => p.id === String(id))?.title ?? "Project";
    const labelOf = (id: string | number) => KANBAN_COLUMNS.find((col) => col.id === String(id))?.label ?? String(id);

    function handleDragStart(event: DragStartEvent) {
        setActiveId(String(event.active.id));
        // The lifted copy keeps the card's own width, whatever the column's
        setOverlayWidth(event.active.rect.current.initial?.width ?? null);
    }

    async function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;
        setActiveId(null);
        if (!over) return;

        const projectId = String(active.id);
        const newStatus = String(over.id);
        if (!KNOWN_STATUSES.has(newStatus)) return;

        const project = localProjects.find((p) => p.id === projectId);
        if (!project || project.status === newStatus || savingIds.current.has(projectId)) return;
        if (newStatus === "completed") {
            setMoveError(null);
            setClosing(project);
            return;
        }

        const previousStatus = project.status;
        savingIds.current.add(projectId);
        setMoveError(null);
        setLocalProjects((prev) =>
            prev.map((p) =>
                p.id === projectId ? { ...p, status: newStatus as ProjectStatus } : p
            )
        );

        let result: ActionState = { ok: true };
        try {
            result = (await onStatusChange?.(projectId, newStatus)) ?? { ok: true };
        } catch (error) {
            console.error(error);
            result = { error: "Couldn't move this project. Please try again." };
        } finally {
            savingIds.current.delete(projectId);
        }

        if (result.error) {
            setLocalProjects((prev) =>
                prev.map((p) => (p.id === projectId ? { ...p, status: previousStatus } : p))
            );
            setMoveError(result.error);
        }
    }

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
        // On touch, press and hold to lift a card; a quick swipe still scrolls the board
        useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
        useSensor(KeyboardSensor)
    );

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={columnUnderPointer}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setActiveId(null)}
            accessibility={{
                announcements: {
                    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
                    onDragOver: ({ active, over }) => over ? `${titleOf(active.id)} is over ${labelOf(over.id)}.` : `${titleOf(active.id)} is not over a column.`,
                    onDragEnd: ({ active, over }) => over ? `${titleOf(active.id)} moved to ${labelOf(over.id)}.` : `${titleOf(active.id)} was dropped back in place.`,
                    onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
                },
            }}
        >
            {moveError && (
                <p className="mb-3 text-body text-destructive" role="alert">{moveError}</p>
            )}
            {/* Columns snap to the edge when browsed sideways; not while dragging, so auto-scroll isn't pulled back */}
            <div className={`flex min-h-[28rem] scroll-px-1 gap-4 overflow-x-auto pb-2 ${activeId ? "" : "snap-x snap-proximity *:snap-start"}`}>
                {columnsWithProjects.map((col) => (
                    <KanbanColumn
                        key={col.id}
                        id={col.id}
                        label={col.label}
                        count={col.projects.length}
                        projects={col.projects}
                        clientNames={clientNames}
                        locale={locale}
                        collapsed={col.id === "archived" && !showArchived}
                    />
                ))}
                {otherProjects.length > 0 && (
                    <div className="flex min-w-[280px] shrink-0 flex-col rounded-lg border border-dashed bg-muted/20">
                        <div className="flex items-center justify-between border-b border-dashed px-3 py-2">
                            <span className="text-body font-medium text-muted-foreground">Other</span>
                            <span className="text-muted-foreground text-meta">{otherProjects.length}</span>
                        </div>
                        <div className="flex flex-col gap-2 p-2">
                            {otherProjects.map((project) => (
                                <KanbanCard key={project.id} project={project} clientName={clientNames[project.client_id ?? ""]} locale={locale} />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {createPortal(
                <DragOverlay dropAnimation={null}>
                    {activeProject ? (
                        <div className="animate-lift cursor-grabbing rounded-card opacity-95 shadow-lg" style={{ width: overlayWidth ?? 280 }}>
                            <KanbanCardOverlay project={activeProject} clientName={clientNames[activeProject.client_id ?? ""]} locale={locale} />
                        </div>
                    ) : null}
                </DragOverlay>,
                document.body
            )}
            <DialogExit value={closing}>
                {(project, open) => <CloseProjectDialogLoader project={project} locale={locale} open={open} onOpenChange={(next) => !next && setClosing(null)} />}
            </DialogExit>
        </DndContext>
    );
}

