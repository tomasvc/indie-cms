"use server";

import { createClient } from "@/lib/supabase/server";
import { databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { toNullable } from "@/lib/schemas/common";
import { expenseCreateSchema, expenseUpdateSchema } from "@/lib/schemas/expense";

const RECEIPTS = "receipts";

async function requireUser() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");
    return { supabase, user };
}

/** A receipt key is only accepted inside the user's own folder, as the bucket's policies require. */
function receiptError(path: string, userId: string): ActionState | null {
    if (path && !path.startsWith(`${userId}/`)) {
        return { error: "Please fix the highlighted fields.", fieldErrors: { receipt_path: ["Upload the receipt again"] } };
    }
    return null;
}

function lockedError(error: { code?: string; message?: string }, fallback: string): ActionState {
    if (error.code === "55000") {
        return { error: "This expense is on a sent invoice, so its amount, date and currency stay as billed. Void that invoice to change them." };
    }
    return databaseError(error, fallback);
}

export async function createExpense(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = expenseCreateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    const { supabase, user } = await requireUser();
    const invalid = receiptError(parsed.data.receipt_path, user.id);
    if (invalid) return invalid;

    const { error } = await supabase.from("expenses").insert({
        ...parsed.data,
        user_id: user.id,
        category: toNullable(parsed.data.category),
        receipt_path: toNullable(parsed.data.receipt_path),
    });
    if (error) return databaseError(error, "Couldn't save this expense. Please try again.");
    return { ok: true };
}

export async function updateExpense(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = expenseUpdateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    const { supabase, user } = await requireUser();
    const invalid = receiptError(parsed.data.receipt_path, user.id);
    if (invalid) return invalid;
    const { id, project_id, spent_on, description, category, amount, currency, rebillable, receipt_path } = parsed.data;

    const { data: current } = await supabase.from("expenses")
        .select("invoice_id, receipt_path")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();
    if (!current) return { error: "This expense couldn't be found. It may have been deleted." };

    // A billed expense keeps what the client was billed; its notes and receipt can still change
    const notes = { description, category: toNullable(category), receipt_path: toNullable(receipt_path) };
    const change = current.invoice_id ? notes : { ...notes, spent_on, amount, currency, rebillable };

    const { error } = await supabase.from("expenses")
        .update(change)
        .eq("id", id)
        .eq("project_id", project_id)
        .eq("user_id", user.id);
    if (error) return lockedError(error, "Couldn't save this expense. Please try again.");

    // A replaced or removed receipt leaves nothing behind in the bucket
    if (current.receipt_path && current.receipt_path !== notes.receipt_path) {
        await supabase.storage.from(RECEIPTS).remove([current.receipt_path]);
    }
    return { ok: true };
}

/** Only an expense that isn't on an invoice can be deleted; its receipt goes with it. */
export async function deleteExpense(formData: FormData): Promise<{ ok?: boolean; error?: string }> {
    const id = String(formData.get("id") ?? "");
    const { supabase, user } = await requireUser();

    const { data, error } = await supabase.from("expenses")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id)
        .is("invoice_id", null)
        .select("receipt_path");
    if (error) {
        console.error(error);
        return { error: "Couldn't delete this expense. Please try again." };
    }
    if (!data?.length) return { error: "This expense is on an invoice, so it can't be deleted. Void or delete that invoice first." };
    const receipt = data[0]?.receipt_path;
    if (receipt) await supabase.storage.from(RECEIPTS).remove([receipt]);
    return { ok: true };
}
