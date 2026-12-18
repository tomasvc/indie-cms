import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Milestone } from "@/types";

export const projectMilestonesQuery = (projectId: string) =>
    queryOptions({
        queryKey: ["milestones", { projectId }],
        queryFn: async (): Promise<Milestone[]> => {
            const { data, error } = await createClient()
                .from("milestones")
                .select("id, user_id, project_id, title, due_date, amount, position, reached_on, created_at, updated_at")
                .eq("project_id", projectId)
                .order("position", { ascending: true })
                .order("created_at", { ascending: true });
            if (error) throw error;
            return (data ?? []).map((row) => ({
                ...row,
                amount: row.amount === null ? null : Number(row.amount),
            })) as Milestone[];
        },
    });
