"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { toNullable } from "@/lib/schemas/common";
import { changePasswordSchema } from "@/lib/schemas/auth";
import { profileSchema, type ProfileFormValues } from "@/lib/schemas/settings";

export async function updateProfile(input: ProfileFormValues): Promise<ActionState> {
    const parsed = profileSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);
    const values = parsed.data;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/auth/login");

    const { error } = await supabase
        .from("profiles")
        .upsert(
            {
                id: user.id,
                full_name: values.full_name,
                company_name: toNullable(values.company_name),
                address: toNullable(values.address),
                avatar_url: toNullable(values.avatar_url),
                hourly_rate: values.hourly_rate,
                currency: values.currency,
                tax_id: toNullable(values.tax_id),
                timezone: toNullable(values.timezone),
                language: toNullable(values.language),
                payment_details: toNullable(values.payment_details),
                payment_terms_days: values.payment_terms_days,
                tax_label: toNullable(values.tax_label),
                tax_rate: values.tax_rate > 0 ? values.tax_rate : null,
                reverse_charge_note: toNullable(values.reverse_charge_note),
                updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
        );

    if (error) return databaseError(error, "Couldn't save your settings. Please try again.");
    return { ok: true };
}

export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/auth/login");
    if (user.is_anonymous) {
        return { error: "Demo workspaces don't have a password. Keep the workspace from the demo section to add one." };
    }

    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return { error: error.message };
    return { ok: true };
}
