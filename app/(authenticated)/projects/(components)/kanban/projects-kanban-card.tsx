"use client";

import { useDraggable } from "@dnd-kit/core";
import { ProjectMark } from "@/components/project-mark";
import { money, projectDateLine } from "@/components/workroom";
import { todayISO } from "@/lib/money";
import { Project } from "@/types";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

/** A white card on the column, the dashboard's radius one step down. */
export const kanbanCardClass = "flex flex-col gap-3 rounded-card bg-card p-3.5 text-card-foreground";

export function KanbanCardContent({
  project,
  clientName,
  locale,
  onTitleClick,
}: {
  project: Project;
  clientName?: string;
  locale: string;
  onTitleClick?: () => void;
}) {
  const today = todayISO();
  const dateLine = projectDateLine(project, locale, today);
  const fee = Number(project.value ?? 0);
  return (
    <>
      <div className="flex items-start gap-3">
        <ProjectMark title={project.title} color={project.color} className="size-9 rounded-control text-caption" />
        <div className="min-w-0">
          <p
            className={cn("text-title leading-snug font-bold", onTitleClick && "cursor-pointer underline-offset-4 hover:underline")}
            onClick={onTitleClick}
          >
            {project.title}
          </p>
          <p className="truncate text-meta font-medium text-muted-foreground">{clientName ?? "No client"}</p>
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-2 text-meta font-semibold">
        <span className="tabular-nums">{fee > 0 ? money(fee, project.currency || "USD", locale) : "—"}</span>
        <span className={dateLine.late ? "text-wr-late" : "text-muted-foreground"}>
          {dateLine.text}
        </span>
      </div>
      {project.progress === null ? (
        <p className="text-meta font-medium text-muted-foreground">No tasks</p>
      ) : (
        <div className="flex items-center gap-2.5">
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={project.progress} aria-label={`${project.title}: ${project.progress}% of tasks done`} className="h-2 flex-1 overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-primary" style={{ width: `${project.progress}%` }} />
          </div>
          <span className="shrink-0 text-meta font-bold tabular-nums">{project.progress}%</span>
        </div>
      )}
    </>
  );
}

interface KanbanCardProps {
  project: Project;
  clientName?: string;
  locale: string;
}

export function KanbanCard({ project, clientName, locale }: KanbanCardProps) {
  const router = useRouter();
  // The lifted copy (DragOverlay) follows the pointer; the card itself stays put, dimmed
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: project.id,
    data: { project },
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        kanbanCardClass,
        // Touch: the card gives under the finger while the hold to lift registers, and no system callout interrupts it
        "cursor-grab touch-manipulation [-webkit-touch-callout:none] transition-[box-shadow,scale] duration-200 ease-arrive hover:ring-2 hover:ring-foreground/10 active:cursor-grabbing pointer-coarse:active:scale-[0.98] motion-reduce:transition-none",
        isDragging && "opacity-50"
      )}
      {...attributes}
      {...listeners}
    >
      <KanbanCardContent project={project} clientName={clientName} locale={locale} onTitleClick={() => router.push(`/projects/${project.id}`)} />
    </div>
  );
}
