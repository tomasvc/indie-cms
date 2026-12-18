"use server";

import { createClient } from "@/lib/supabase/server";
import { databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { toNullable } from "@/lib/schemas/common";
import { noteCreateSchema, noteUpdateSchema } from "@/lib/schemas/note";
import { todayISO } from "@/lib/money";

async function requireUser() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");
    return { supabase, user };
}

/** A note can't be dated in the future: the log is what happened. */
function futureError(day: string): ActionState | null {
    return day > todayISO() ? { error: "Please fix the highlighted fields.", fieldErrors: { happened_on: ["That day hasn't happened yet"] } } : null;
}

function noteError(error: { code?: string; message?: string }): ActionState {
    if (error.code === "23514" && error.message?.includes("another client")) {
        return { error: "That project belongs to another client." };
    }
    return databaseError(error, "Couldn't save this note. Please try again.");
}

/** Logging a call, email, meeting or decision also moves the client's last contact (the database does it). */
export async function createNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = noteCreateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    const future = futureError(parsed.data.happened_on);
    if (future) return future;

    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("notes").insert({
        user_id: user.id,
        kind: parsed.data.kind,
        body: parsed.data.body,
        happened_on: parsed.data.happened_on,
        client_id: toNullable(parsed.data.client_id),
        project_id: toNullable(parsed.data.project_id),
    });
    if (error) return noteError(error);
    return { ok: true };
}

export async function updateNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = noteUpdateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    const future = futureError(parsed.data.happened_on);
    if (future) return future;

    const { supabase, user } = await requireUser();
    const { data, error } = await supabase.from("notes")
        .update({ kind: parsed.data.kind, body: parsed.data.body, happened_on: parsed.data.happened_on })
        .eq("id", parsed.data.id)
        .eq("user_id", user.id)
        .select("id");
    if (error) return noteError(error);
    if (!data?.length) return { error: "This note couldn't be found. It may have been deleted." };
    return { ok: true };
}

export async function deleteNote(formData: FormData): Promise<{ ok?: boolean; error?: string }> {
    const id = String(formData.get("id") ?? "");
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("notes").delete().eq("id", id).eq("user_id", user.id);
    if (error) {
        console.error(error);
        return { error: "Couldn't delete this note. Please try again." };
    }
    return { ok: true };
}
