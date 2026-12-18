"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { panelClass } from "@/components/workroom";
import { cn } from "@/lib/utils";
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

const CLIENTS_VIEW_KEY = "clients-view";

function ClientsListFallback() {
  return (
    <div className={cn(panelClass, "py-2 @2xl/page:py-2")}>
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex items-center gap-3.5 border-t py-3.5 first:border-t-0">
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-44 max-w-full" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
          <Skeleton className="hidden h-8 w-24 @xl/page:block" />
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  );
}

function ClientsTableFallback() {
  return (
    <div className={cn(panelClass, "overflow-hidden px-0 pt-1 pb-1 @2xl/page:px-0 @2xl/page:pt-1")}>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Company</TableHead>
          <TableHead>Contact</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Billed</TableHead>
          <TableHead>Owed</TableHead>
          <TableHead>Last contact</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {[...Array(6)].map((_, i) => (
          <TableRow key={i}>
            <TableCell><Skeleton className="h-4 w-28" /></TableCell>
            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
            <TableCell><Skeleton className="h-4 w-36" /></TableCell>
            <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
            <TableCell><Skeleton className="h-4 w-16" /></TableCell>
            <TableCell><Skeleton className="h-4 w-16" /></TableCell>
            <TableCell><Skeleton className="h-4 w-28" /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </div>
  );
}

export type ClientsViewType = "list" | "table";

export function getStoredClientsView(): ClientsViewType {
  if (typeof window === "undefined") return "list";
  const stored = window.localStorage.getItem(CLIENTS_VIEW_KEY);
  if (stored === "list" || stored === "table") return stored;
  return "list";
}

export function ClientsPageFallback() {
  const [view, setView] = useState<ClientsViewType>("list");

  useEffect(() => {
    setView(getStoredClientsView());
  }, []);

  return (
    <div className="flex flex-col gap-5 @4xl/page:gap-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-36 @4xl/page:h-10" />
        </div>
        <Skeleton className="h-11 w-full rounded-control @xl/page:w-36" />
      </div>
      <Tabs value={view} className="flex flex-col gap-4">
        <TabsList className="hidden @xl/page:inline-flex">
          <TabsTrigger value="list">List</TabsTrigger>
          <TabsTrigger value="table">Table</TabsTrigger>
        </TabsList>
        <div className={view === "list" ? undefined : "@xl/page:hidden"}><ClientsListFallback /></div>
        {view === "table" && <div className="hidden @xl/page:block"><ClientsTableFallback /></div>}
      </Tabs>
    </div>
  );
}
