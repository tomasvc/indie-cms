import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import type { Expense } from "@/types";

export const projectExpensesQuery = (projectId: string) =>
    queryOptions({
        queryKey: ["expenses", { projectId }],
        queryFn: async (): Promise<Expense[]> => {
            const { data, error } = await createClient()
                .from("expenses")
                .select("id, user_id, project_id, invoice_id, spent_on, description, category, amount, currency, rebillable, receipt_path, created_at, updated_at")
                .eq("project_id", projectId)
                .order("spent_on", { ascending: false })
                .order("created_at", { ascending: false });
            if (error) throw error;
            return (data ?? []).map((row) => ({ ...row, amount: Number(row.amount) })) as Expense[];
        },
    });
