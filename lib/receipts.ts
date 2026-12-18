"use client";

import { createClient } from "@/lib/supabase/client";

export const RECEIPTS_BUCKET = "receipts";
export const RECEIPT_MAX_BYTES = 10 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/png", "image/jpeg", "image/webp", "image/heic", "application/pdf"];

/** Uploads a receipt into the user's own folder of the private bucket and returns its key. */
export async function uploadReceipt(file: File): Promise<string> {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not signed in");
    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from(RECEIPTS_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw error;
    return path;
}

/** Removes a receipt that was uploaded but never saved with an expense. */
export async function discardReceipt(path: string) {
    await createClient().storage.from(RECEIPTS_BUCKET).remove([path]);
}

/**
 * Opens a receipt in a new tab through a short-lived signed link. The tab opens first, during the
 * click, so popup blockers allow it; the link is filled in once it's signed.
 */
export async function openReceipt(path: string) {
    const tab = window.open("", "_blank");
    const { data, error } = await createClient().storage.from(RECEIPTS_BUCKET).createSignedUrl(path, 300);
    if (error || !data) {
        tab?.close();
        throw error ?? new Error("Couldn't open the receipt");
    }
    if (tab) tab.location.href = data.signedUrl;
    else window.location.href = data.signedUrl;
}
