"use server"
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PG_ERROR, databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { id as idSchema } from "@/lib/schemas/common";
import {
    invoiceCreateSchema,
    invoiceIdSchema,
    paymentIdSchema,
    recordPaymentSchema,
    type InvoiceFormValues,
} from "@/lib/schemas/invoice";

const DUPLICATE_CODE: ActionState = {
    error: "Please fix the highlighted fields.",
    fieldErrors: { code: ["You already have an invoice with this reference number."] },
};

const NOT_FOUND: ActionState = { error: "This invoice couldn't be found." };

async function requireUser() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");
    return { supabase, user };
}

/** Totals are deliberately not sent; the database computes them from the line items. */
function toInvoicePayload(values: InvoiceFormValues) {
    return {
        p_invoice: {
            project_id: values.projectId,
            client_id: values.clientId,
            code: values.code,
            currency: values.currency,
            issue_date: values.issueDate,
            due_date: values.dueDate,
            notes: values.notes,
            discount_type: values.discountType,
            discount_value: values.discountValue,
            tax_label: values.taxLabel,
            tax_rate: values.taxRate,
            tax_note: values.taxNote,
        },
        p_line_items: values.lineItems.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unit: item.unit,
            unit_price: item.unitPrice,
        })),
    };
}

/** Why a sent invoice can't simply be saved: the form asks to confirm a revision and tries again. */
export type InvoiceSaveState = ActionState & { needsRevision?: boolean };

const HAS_PAYMENTS = "Money has been received on this invoice, so it can't change. Remove its payments first.";

function invoiceWriteError(error: { code?: string; message?: string }, fallback: string): InvoiceSaveState {
    if (error.code === PG_ERROR.UNIQUE_VIOLATION && error.message?.includes("one_live_per_milestone")) {
        return { error: "That milestone already has an invoice. Void it first to bill the milestone again." };
    }
    if (error.code === PG_ERROR.CHECK_VIOLATION && error.message?.includes("milestone belongs")) {
        return { error: "That milestone belongs to another project. Start the invoice from the project it belongs to." };
    }
    if (error.code === PG_ERROR.UNIQUE_VIOLATION) return DUPLICATE_CODE;
    if (error.code === "P0002") return NOT_FOUND;
    if (error.code === "55000") return { error: HAS_PAYMENTS };
    if (error.code === "55001") return { error: "This invoice has been sent. Confirm that you're revising it.", needsRevision: true };
    if (error.code === "55002") return { error: "Void invoices can't be edited. Create a new invoice instead." };
    if (error.code === "P0003") return { error: "Some of this time has already been invoiced. Reload the page and try again." };
    if (error.code === "P0004") return { error: "Some of these expenses have already been invoiced. Reload the page and try again." };
    return databaseError(error, fallback);
}

export async function createInvoice(input: InvoiceFormValues): Promise<ActionState> {
    const parsed = invoiceCreateSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);

    const { supabase } = await requireUser();
    const payload = toInvoicePayload(parsed.data);
    const { data: newId, error } = await supabase.rpc("create_invoice", {
        ...payload,
        p_invoice: { ...payload.p_invoice, milestone_id: parsed.data.milestoneId ?? null },
        p_time_entry_ids: parsed.data.timeEntryIds ?? [],
        p_expense_ids: parsed.data.expenseIds ?? [],
    });
    if (error) return invoiceWriteError(error, "Couldn't create this invoice. Please try again.");

    // Open the new invoice so it's clear it was created, with print and share one click away
    redirect(`/invoices/${newId}`);
}

/** `revise` confirms changing an invoice the client already has; it's counted and dated on the invoice. */
export async function updateInvoice(id: string, input: InvoiceFormValues, revise = false): Promise<InvoiceSaveState> {
    const parsedId = idSchema("Invoice").safeParse(id);
    if (!parsedId.success) return NOT_FOUND;

    const parsed = invoiceCreateSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);

    const { supabase } = await requireUser();
    const { error } = await supabase.rpc("update_invoice", {
        p_id: parsedId.data,
        ...toInvoicePayload(parsed.data),
        p_revise: revise,
    });
    if (error) return invoiceWriteError(error, "Couldn't save this invoice. Please try again.");
    return { ok: true };
}

/**
 * Money received. The database adds it to the invoice and settles the invoice once the balance is
 * covered; a draft that's paid becomes sent. Returns whether this payment settled it.
 */
export async function recordPayment(_prev: ActionState, formData: FormData): Promise<ActionState & { settled?: boolean }> {
    const parsed = recordPaymentSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    const { invoice_id, amount, paid_on, method, note } = parsed.data;

    const { supabase, user } = await requireUser();
    const { error } = await supabase.rpc("record_payment", {
        p_invoice_id: invoice_id,
        p_amount: amount,
        p_paid_on: paid_on,
        p_method: method,
        p_note: note ?? null,
    });
    if (error) {
        if (error.code === "P0004") {
            return { error: "Please fix the highlighted fields.", fieldErrors: { amount: ["That's more than is left to pay on this invoice."] } };
        }
        if (error.code === "P0002") return NOT_FOUND;
        if (error.code === "55000") return { error: error.message.endsWith("full") ? "This invoice is already paid in full." : "Void invoices can't take a payment." };
        return databaseError(error, "Couldn't record this payment. Please try again.");
    }

    // The database logs the payment, which also moves the client's last contact
    const { data } = await supabase.from("invoices").select("status").eq("id", invoice_id).eq("user_id", user.id).maybeSingle();
    return { ok: true, settled: data?.status === "paid" };
}

/** Takes a payment back off its invoice, e.g. one recorded by mistake. A paid invoice goes back to sent. */
export async function removePayment(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = paymentIdSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: "This payment couldn't be found." };

    const { supabase } = await requireUser();
    const { error } = await supabase.rpc("remove_payment", { p_payment_id: parsed.data.id });
    if (error) {
        if (error.code === "P0002") return { error: "This payment couldn't be found. It may already be removed." };
        return databaseError(error, "Couldn't remove this payment. Please try again.");
    }
    return { ok: true };
}

/** Records that a reminder went out for a sent invoice: counted, dated, and it's contact with the client. */
export async function recordInvoiceReminder(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = invoiceIdSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return NOT_FOUND;

    const { supabase, user } = await requireUser();
    const { data: invoice, error: readError } = await supabase
        .from("invoices")
        .select("reminder_count, status")
        .eq("id", parsed.data.id)
        .eq("user_id", user.id)
        .maybeSingle();
    if (readError) return databaseError(readError, "Couldn't record the reminder. Please try again.");
    if (!invoice) return NOT_FOUND;
    if (invoice.status !== "sent") return { error: "Only sent invoices that aren't paid can be chased." };

    const now = new Date().toISOString();
    const { error } = await supabase
        .from("invoices")
        .update({ reminder_count: (invoice.reminder_count ?? 0) + 1, last_reminded_at: now })
        .eq("id", parsed.data.id)
        .eq("user_id", user.id);
    if (error) return databaseError(error, "Couldn't record the reminder. Please try again.");
    return { ok: true };
}

export async function deleteInvoice(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = invoiceIdSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return NOT_FOUND;

    const { supabase, user } = await requireUser();
    // Only a draft can be deleted. Once an invoice is sent the client has seen it, so it stays on
    // record (void it instead), and payments are the record of money received
    const { data, error } = await supabase
        .from("invoices")
        .delete()
        .eq("id", parsed.data.id)
        .eq("user_id", user.id)
        .eq("status", "draft")
        .eq("amount_paid", 0)
        .select("id");

    // Time billed on this invoice goes back to "unbilled" (time_entries.invoice_id is ON DELETE SET NULL)
    if (error) return databaseError(error, "Couldn't delete this invoice. Please try again.");
    if (!data?.length) return { error: "Only a draft can be deleted. A sent invoice stays on record: void it instead." };

    return { ok: true };
}

export async function markInvoiceSent(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = invoiceIdSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return NOT_FOUND;

    const { supabase, user } = await requireUser();
    // sent_at is stamped by the invoices_stamp_sent_at trigger
    const { data, error } = await supabase
        .from("invoices")
        .update({ status: "sent" })
        .eq("id", parsed.data.id)
        .eq("user_id", user.id)
        .eq("status", "draft")
        .select("id, client_id");

    if (error) return databaseError(error, "Couldn't mark this invoice as sent. Please try again.");
    if (!data?.length) return { error: "Only draft invoices can be marked as sent." };

    return { ok: true };
}

/** A sent invoice goes back to being a draft, e.g. to change it before sending it again. */
export async function markInvoiceDraft(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = invoiceIdSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return NOT_FOUND;

    const { supabase, user } = await requireUser();
    const { data, error } = await supabase
        .from("invoices")
        .update({ status: "draft" })
        .eq("id", parsed.data.id)
        .eq("user_id", user.id)
        .eq("status", "sent")
        .eq("amount_paid", 0)
        .select("id");

    if (error) return databaseError(error, "Couldn't move this invoice back to draft. Please try again.");
    if (!data?.length) return { error: "Only sent invoices with no payments can go back to draft." };

    return { ok: true };
}

/** Cancels an unpaid invoice but keeps it on record. Its share link stops working. */
export async function voidInvoice(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = invoiceIdSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return NOT_FOUND;

    const { supabase, user } = await requireUser();
    const { data, error } = await supabase
        .from("invoices")
        .update({ status: "void", share_token: null })
        .eq("id", parsed.data.id)
        .eq("user_id", user.id)
        .in("status", ["draft", "sent"])
        .eq("amount_paid", 0)
        .select("id");

    if (error) return databaseError(error, "Couldn't void this invoice. Please try again.");
    if (!data?.length) return { error: "Only invoices with no payments can be voided. Remove its payments first." };

    return { ok: true };
}

/** Returns the invoice's share token, creating one if it isn't shared yet. */
export async function enableInvoiceSharing(invoiceId: string): Promise<ActionState & { token?: string }> {
    const parsed = idSchema("Invoice").safeParse(invoiceId);
    if (!parsed.success) return NOT_FOUND;

    const { supabase, user } = await requireUser();
    const { data: existing, error: readError } = await supabase
        .from("invoices")
        .select("share_token, status")
        .eq("id", parsed.data)
        .eq("user_id", user.id)
        .maybeSingle();
    if (readError) return databaseError(readError, "Couldn't create a share link. Please try again.");
    if (!existing) return NOT_FOUND;
    if (existing.status === "void") return { error: "Void invoices can't be shared." };
    if (existing.share_token) return { ok: true, token: existing.share_token };

    const token = crypto.randomUUID();
    const { error } = await supabase
        .from("invoices")
        .update({ share_token: token })
        .eq("id", parsed.data)
        .eq("user_id", user.id);
    if (error) return databaseError(error, "Couldn't create a share link. Please try again.");

    return { ok: true, token };
}

/** Turns the link off; anyone holding the old link sees "not found". */
export async function disableInvoiceSharing(invoiceId: string): Promise<ActionState> {
    const parsed = idSchema("Invoice").safeParse(invoiceId);
    if (!parsed.success) return NOT_FOUND;

    const { supabase, user } = await requireUser();
    const { error } = await supabase
        .from("invoices")
        .update({ share_token: null })
        .eq("id", parsed.data)
        .eq("user_id", user.id);
    if (error) return databaseError(error, "Couldn't turn off the share link. Please try again.");

    return { ok: true };
}
