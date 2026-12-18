import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Note } from "@/types";

const COLUMNS = "id, user_id, client_id, project_id, kind, body, happened_on, created_at, updated_at";

/** A client's log, its projects' notes included, newest first. */
export const clientNotesQuery = (clientId: string) =>
    queryOptions({
        queryKey: ["notes", { clientId }],
        queryFn: async (): Promise<Note[]> => {
            const { data, error } = await createClient()
                .from("notes")
                .select(COLUMNS)
                .eq("client_id", clientId)
                .order("happened_on", { ascending: false })
                .order("created_at", { ascending: false });
            if (error) throw error;
            return (data ?? []) as Note[];
        },
    });

/** A project's log, newest first. */
export const projectNotesQuery = (projectId: string) =>
    queryOptions({
        queryKey: ["notes", { projectId }],
        queryFn: async (): Promise<Note[]> => {
            const { data, error } = await createClient()
                .from("notes")
                .select(COLUMNS)
                .eq("project_id", projectId)
                .order("happened_on", { ascending: false })
                .order("created_at", { ascending: false });
            if (error) throw error;
            return (data ?? []) as Note[];
        },
    });
