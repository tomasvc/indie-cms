"use client";

import { panelClass } from "@/components/workroom";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEffect, useState } from "react";

const PROJECTS_VIEW_KEY = "projects-view";

function ProjectsListFallback() {
  return (
    <div className={cn(panelClass, "pb-3")}>
      <Skeleton className="h-5 w-20" />
      {[...Array(4)].map((_, i) => (
        <div key={i} className="flex items-center gap-3.5 border-t py-3.5 first:mt-2 first:border-t-0">
          <Skeleton className="size-10 rounded-control" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="hidden h-2 w-40 rounded-full @xl/page:block" />
          <Skeleton className="h-4 w-10" />
        </div>
      ))}
    </div>
  );
}

function ProjectsKanbanFallback() {
  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {[...Array(5)].map((_, colIndex) => (
        <div key={colIndex} className="flex min-w-[280px] shrink-0 flex-col rounded-panel bg-wr-tile/60 dark:bg-transparent dark:ring-1 dark:ring-border dark:ring-inset">
          <div className="px-4 pt-4 pb-2.5">
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="flex min-h-[120px] flex-col gap-2 p-2 pt-0">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="flex flex-col gap-3 rounded-card bg-card p-3.5">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-9 rounded-control" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ProjectsTableFallback() {
  return (
    <div className={cn(panelClass, "overflow-hidden px-0 pt-1 pb-1 @2xl/page:px-0 @2xl/page:pt-1")}>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-4">Project</TableHead>
          <TableHead>Client</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Progress</TableHead>
          <TableHead className="text-right">Value</TableHead>
          <TableHead>Start date</TableHead>
          <TableHead>Due date</TableHead>
          <TableHead className="pr-4">Completed</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...Array(6)].map((_, i) => (
          <TableRow key={i}>
            <TableCell className="pl-4"><Skeleton className="h-4 w-32" /></TableCell>
            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
            <TableCell><Skeleton className="h-4 w-16" /></TableCell>
            <TableCell><Skeleton className="ml-auto h-4 w-8" /></TableCell>
            <TableCell><Skeleton className="ml-auto h-4 w-14" /></TableCell>
            <TableCell><Skeleton className="h-4 w-20" /></TableCell>
            <TableCell><Skeleton className="h-4 w-20" /></TableCell>
            <TableCell className="pr-4"><Skeleton className="h-4 w-20" /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </div>
  );
}

export type ProjectsViewType = "list" | "kanban" | "table";

export function getStoredProjectsView(): ProjectsViewType {
  if (typeof window === "undefined") return "list";
  const stored = window.localStorage.getItem(PROJECTS_VIEW_KEY);
  if (stored === "list" || stored === "kanban" || stored === "table")
    return stored;
  return "list";
}

export function ProjectsPageFallback() {
  const [view, setView] = useState<ProjectsViewType>("list");

  useEffect(() => {
    setView(getStoredProjectsView());
  }, []);

  return (
    <div className="flex flex-col gap-5 @4xl/page:gap-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-40 @4xl/page:h-10" />
        </div>
        <Skeleton className="h-11 w-full rounded-control @xl/page:w-36" />
      </div>
      <Tabs value={view} className="flex flex-col gap-4">
        <TabsList className="hidden @xl/page:inline-flex">
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="kanban">Kanban</TabsTrigger>
          <TabsTrigger value="table">Table</TabsTrigger>
        </TabsList>
        <div className={view === "list" ? undefined : "@xl/page:hidden"}><ProjectsListFallback /></div>
        {view === "kanban" && <div className="hidden @xl/page:block"><ProjectsKanbanFallback /></div>}
        {view === "table" && <div className="hidden @xl/page:block"><ProjectsTableFallback /></div>}
      </Tabs>
    </div>
  );
}
