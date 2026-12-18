"use client";

import { useDroppable } from "@dnd-kit/core";
import { Project } from "@/types";
import { KanbanCard } from "./projects-kanban-card";
import { cn } from "@/lib/utils";

interface KanbanColumnProps {
  id: string;
  label: string;
  count: number;
  projects: Project[];
  clientNames: Record<string, string>;
  locale: string;
  /** A narrow drop target with no cards, for a column that's filtered out. */
  collapsed?: boolean;
}

export function KanbanColumn({ id, label, count, projects, clientNames, locale, collapsed = false }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });

  if (collapsed) {
    return (
      <div
        ref={setNodeRef}
        className={cn(
          // A slim strip, so four full columns and the target still fit a 1440px window
          "flex w-12 shrink-0 items-center justify-center rounded-panel border-2 border-dashed transition-colors",
          isOver && "bg-wr-tile ring-2 ring-primary/30 ring-inset"
        )}
        title="Drop a project here to archive it"
      >
        <span className="rotate-180 text-body font-semibold whitespace-nowrap text-muted-foreground [writing-mode:vertical-rl]">
          Drop to archive
        </span>
      </div>
    );
  }

  return (
    // The whole column is the drop target, header and empty space included, not just its cards
    <div
      ref={setNodeRef}
      className={cn(
        "flex min-w-[280px] shrink-0 flex-col rounded-panel bg-wr-tile/60 transition-colors dark:bg-transparent dark:ring-1 dark:ring-border dark:ring-inset",
        isOver && "bg-wr-tile ring-2 ring-primary/30 ring-inset"
      )}
    >
      <div className="flex items-baseline gap-2 px-4 pt-3.5 pb-2">
        <span className="text-title font-bold">{label}</span>
        <span className="text-body font-semibold text-muted-foreground tabular-nums">{count}</span>
      </div>
      <div className="flex min-h-[120px] flex-1 flex-col gap-2 p-2 pt-0">
        {projects.length === 0 ? (
          <p className="flex flex-1 items-center justify-center py-6 text-center text-meta font-medium text-muted-foreground">
            No projects
          </p>
        ) : (
          projects.map((project) => <KanbanCard key={project.id} project={project} clientName={clientNames[project.client_id ?? ""]} locale={locale} />)
        )}
      </div>
    </div>
  );
}
