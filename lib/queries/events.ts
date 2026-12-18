import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { AppEvent } from "@/types";

/** A project's recorded changes (fee, dates, status, write-off), newest first. */
export const projectEventsQuery = (projectId: string) =>
    queryOptions({
        queryKey: ["events", { projectId }],
        queryFn: async (): Promise<AppEvent[]> => {
            const { data, error } = await createClient()
                .from("events")
                .select("id, user_id, occurred_at, kind, client_id, project_id, invoice_id, task_id, data")
                .eq("project_id", projectId)
                // The change log only: the rest of the project's activity lives in the same table
                .like("kind", "project.%")
                .order("occurred_at", { ascending: false })
                .limit(100);
            if (error) throw error;
            return (data ?? []) as AppEvent[];
        },
    });
