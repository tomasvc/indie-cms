"use server";

import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { id, toNullable } from "@/lib/schemas/common";
import { milestoneCreateSchema, milestoneReachedSchema, milestoneUpdateSchema } from "@/lib/schemas/milestone";
import { todayISO } from "@/lib/money";
import { invoiceRef } from "@/lib/helpers/invoices";

export async function createMilestone(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = milestoneCreateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);

    const supabase = await createClient();
    // New milestones go after the existing ones, for the undated ones' order
    const { count } = await supabase.from("milestones").select("id", { count: "exact", head: true }).eq("project_id", parsed.data.project_id);
    const { error } = await supabase.from("milestones").insert({
        project_id: parsed.data.project_id,
        title: parsed.data.title,
        due_date: toNullable(parsed.data.due_date),
        amount: parsed.data.amount ?? null,
        position: count ?? 0,
    });
    if (error) return databaseError(error, "Couldn't add this milestone. Please try again.");
    return { ok: true };
}

export async function updateMilestone(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = milestoneUpdateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);

    const supabase = await createClient();
    const { error } = await supabase
        .from("milestones")
        .update({ title: parsed.data.title, due_date: toNullable(parsed.data.due_date), amount: parsed.data.amount ?? null })
        .eq("id", parsed.data.id)
        .eq("project_id", parsed.data.project_id);
    if (error) return databaseError(error, "Couldn't save this milestone. Please try again.");
    return { ok: true };
}

/** Marks a milestone reached on a day (today by default), or clears it. */
export async function setMilestoneReached(milestoneId: string, projectId: string, reachedOn: string | null): Promise<ActionState> {
    const parsed = milestoneReachedSchema.safeParse({ id: milestoneId, project_id: projectId, reached_on: reachedOn });
    if (!parsed.success) return validationError(parsed.error);
    if (parsed.data.reached_on && parsed.data.reached_on > todayISO()) return { error: "A milestone can't be reached on a day that hasn't come yet." };

    const supabase = await createClient();
    const { error } = await supabase
        .from("milestones")
        .update({ reached_on: parsed.data.reached_on })
        .eq("id", parsed.data.id)
        .eq("project_id", parsed.data.project_id);
    if (error) return databaseError(error, "Couldn't update this milestone. Please try again.");
    return { ok: true };
}

const milestoneDeleteSchema = z.object({ id: id("Milestone"), project_id: id("Project") });

/** Its tasks stay, without a milestone. One with a live invoice stays too: void the invoice first. */
export async function deleteMilestone(formData: FormData): Promise<ActionState> {
    const parsed = milestoneDeleteSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: "This milestone couldn't be found." };

    const supabase = await createClient();
    const { data: invoice } = await supabase
        .from("invoices")
        .select("code")
        .eq("milestone_id", parsed.data.id)
        .neq("status", "void")
        .maybeSingle();
    if (invoice) return { error: `${invoiceRef(invoice.code)} bills this milestone. Void that invoice to remove the milestone.` };

    const { error } = await supabase.from("milestones").delete().eq("id", parsed.data.id).eq("project_id", parsed.data.project_id);
    if (error) return databaseError(error, "Couldn't remove this milestone. Please try again.");
    return { ok: true };
}
