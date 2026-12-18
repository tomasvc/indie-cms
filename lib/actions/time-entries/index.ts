"use server";

import { createClient } from "@/lib/supabase/server";
import { databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { toNullable } from "@/lib/schemas/common";
import { timeEntryCreateSchema, timeEntryUpdateSchema } from "@/lib/schemas/time-entry";

export async function createTimeEntry(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = timeEntryCreateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    const { description, save_rate, ...values } = parsed.data;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const { error } = await supabase.from("time_entries").insert({
        ...values,
        user_id: user.id,
        description: toNullable(description),
        approved: false,
    });

    if (error) return databaseError(error, "Couldn't log this time. Please try again.");

    // The project had no rate in its own currency; the one just given becomes it, so the next entry
    // starts there. Only fills a missing rate: a rate already on the project is never overwritten here.
    if (save_rate && values.rate > 0) {
        await supabase.from("projects")
            .update({ hourly_rate: values.rate })
            .eq("id", values.project_id)
            .eq("user_id", user.id)
            .is("hourly_rate", null);
    }
    return { ok: true };
}

export async function updateTimeEntry(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = timeEntryUpdateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    const { id, project_id, description, entry_date, task_id, hours, rate, billable } = parsed.data;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    // Time on an invoice keeps the hours, date and rate the client was billed for; only its notes change
    const { data: current } = await supabase.from("time_entries")
        .select("invoice_id")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();
    const change = current?.invoice_id
        ? { description: toNullable(description), task_id }
        : { entry_date, task_id, hours, rate, billable, description: toNullable(description) };

    const { error } = await supabase.from("time_entries")
        .update(change)
        .eq("id", id)
        .eq("project_id", project_id)
        .eq("user_id", user.id);

    if (error) return databaseError(error, "Couldn't save this entry. Please try again.");
    return { ok: true };
}

/** Billed time is part of an invoice, so only time that isn't on one can be deleted. */
export async function deleteTimeEntry(formData: FormData): Promise<{ ok?: boolean; error?: string }> {
    const id = formData.get("id") as string;
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const { data, error } = await supabase.from("time_entries")
        .delete().eq("id", id)
        .eq("user_id", user.id)
        .is("invoice_id", null)
        .select("id");

    if (error) {
        console.error(error);
        return { error: "Couldn't delete this time. Please try again." };
    }
    if (!data?.length) return { error: "This time is on an invoice, so it can't be deleted. Void or delete that invoice first." };
    return { ok: true };
}
