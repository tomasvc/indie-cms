"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { onboardingSchema, type OnboardingValues } from "@/lib/schemas/settings";

export async function getOnboardingStatus(userId: string): Promise<boolean> {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("profiles")
        .select("onboarding_completed_at")
        .eq("id", userId)
        .maybeSingle();

    if (error) return false;
    return Boolean(data?.onboarding_completed_at);
}

/** Pass `null` when the user skips the details step, so nothing they typed is saved. */
export async function completeOnboarding(input: OnboardingValues | null): Promise<ActionState> {
    const parsed = input ? onboardingSchema.safeParse(input) : null;
    if (parsed && !parsed.success) return validationError(parsed.error);

    const supabase = await createClient();
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
        redirect("/auth/login");
    }

    const details = parsed?.data;
    const { error } = await supabase
        .from("profiles")
        .upsert(
            {
                id: user.id,
                full_name:
                    details?.full_name ||
                    ((user.user_metadata?.full_name as string | undefined) ?? user.email ?? ""),
                ...(details?.company_name && { company_name: details.company_name }),
                ...(details && { currency: details.currency }),
                ...(details?.hourly_rate && { hourly_rate: details.hourly_rate }),
                onboarding_completed_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
        );

    if (error) return databaseError(error);

    // Redirect is done by the client after success so we avoid the redirect-throw
    // being caught. The client will do a full page load to /dashboard.
    return { ok: true };
}
