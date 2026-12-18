"use client";

import { Project } from "@/types";
import { KanbanCardContent, kanbanCardClass } from "./projects-kanban-card";

export function KanbanCardOverlay({ project, clientName, locale }: { project: Project; clientName?: string; locale: string }) {
  return (
    <div className={`${kanbanCardClass} ring-2 ring-primary/25`}>
      <KanbanCardContent project={project} clientName={clientName} locale={locale} />
    </div>
  );
}
