import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { withTaskProgress } from "@/lib/helpers/projects";
import type { Project } from "@/types";

export const projectsQuery = queryOptions({
    queryKey: ["projects"],
    queryFn: async () => {
        const { data, error } = await createClient().from("projects").select("*, tasks(count)");
        if (error) throw error;
        return (data ?? []).map(withTaskProgress) as Project[];
    },
});
