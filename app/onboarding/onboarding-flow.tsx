"use client";

import { useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AuthFrame, AuthHeading, AuthShell } from "@/components/auth-shell";
import { completeOnboarding } from "@/lib/actions/onboarding";
import { errorsFor as fieldErrorsFor, toFieldErrors, type FieldErrors } from "@/lib/forms/action-state";
import { CURRENCY_OPTIONS } from "@/lib/constants/profile";
import { userQuery } from "@/lib/queries/account";
import { onboardingSchema, type OnboardingValues } from "@/lib/schemas/settings";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";

type Draft = Omit<OnboardingValues, "hourly_rate"> & { hourly_rate: string };

const noopSubscribe = () => () => {};

/**
 * First run continues the sign-up screens: the same slab on the left, and the form where sign-up's
 * sat. Everything can be skipped and changed later in Settings; the dashboard opens once it is
 * done or skipped.
 */
export function OnboardingFlow() {
    // The account is read only once hydrated, or the preview's server HTML and first client render disagree.
    const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
    const { data } = useQuery(userQuery);
    const user = hydrated ? data : undefined;
    const suggestedName = (user?.user_metadata?.full_name as string | undefined) ?? "";
    const [draft, setDraft] = useState<Draft | null>(null);
    const details: Draft = draft ?? { full_name: suggestedName, company_name: "", currency: "USD", hourly_rate: "" };
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [pending, setPending] = useState<"save" | "skip" | null>(null);
    const [error, setError] = useState<string | null>(null);

    const update = (patch: Partial<Draft>) => setDraft({ ...details, ...patch });
    const errorsFor = (name: keyof OnboardingValues) => fieldErrorsFor(fieldErrors, name);

    const finish = async (input: OnboardingValues | null) => {
        setPending(input ? "save" : "skip");
        setError(null);
        try {
            const result = await completeOnboarding(input);
            if (!result.ok) {
                setPending(null);
                setError(result.error ?? "Couldn't save that. Please try again.");
                if (result.fieldErrors) setFieldErrors(result.fieldErrors);
                return;
            }
            window.location.href = "/dashboard";
        } catch (e) {
            setPending(null);
            setError(e instanceof Error ? e.message : "Couldn't save that. Please try again.");
        }
    };

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        const parsed = onboardingSchema.safeParse({ ...details, hourly_rate: details.hourly_rate === "" ? 0 : Number(details.hourly_rate) });
        if (!parsed.success) {
            setFieldErrors(toFieldErrors(parsed.error));
            return;
        }
        setFieldErrors({});
        finish(parsed.data);
    };

    return (
        <AuthFrame>
            <UnsavedChangesGuard when={draft !== null && pending === null} />
            <AuthShell>
                <form onSubmit={submit} noValidate className="flex flex-col gap-8">
                    <AuthHeading
                        title="Set up your invoices"
                        description="These details go on every invoice you send. You can change them later in Settings."
                    />

                    <div className="flex flex-col gap-5">
                        <Field className="gap-2" data-invalid={!!errorsFor("full_name")}>
                            <FieldLabel htmlFor="full_name">Your name</FieldLabel>
                            <Input id="full_name" autoComplete="name" value={details.full_name} onChange={(e) => update({ full_name: e.target.value })} aria-invalid={!!errorsFor("full_name")} />
                            <FieldError errors={errorsFor("full_name")} />
                        </Field>
                        <Field className="gap-2" data-invalid={!!errorsFor("company_name")}>
                            <FieldLabel htmlFor="company_name">Business name</FieldLabel>
                            <Input id="company_name" autoComplete="organization" placeholder="Optional" value={details.company_name} onChange={(e) => update({ company_name: e.target.value })} aria-invalid={!!errorsFor("company_name")} />
                            <FieldError errors={errorsFor("company_name")} />
                        </Field>
                        <Field className="gap-2" data-invalid={!!errorsFor("currency")}>
                            <FieldLabel htmlFor="currency">Currency you bill in</FieldLabel>
                            <Select value={details.currency} onValueChange={(currency) => update({ currency: currency as Draft["currency"] })}>
                                <SelectTrigger id="currency" className="w-full" aria-invalid={!!errorsFor("currency")}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {CURRENCY_OPTIONS.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldError errors={errorsFor("currency")} />
                        </Field>
                        <Field className="gap-2" data-invalid={!!errorsFor("hourly_rate")}>
                            <FieldLabel htmlFor="hourly_rate">Hourly rate</FieldLabel>
                            <div className="relative">
                                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-body text-muted-foreground" aria-hidden>{details.currency}</span>
                                <Input id="hourly_rate" type="number" inputMode="decimal" min={0} step={1} placeholder="Optional" value={details.hourly_rate} onChange={(e) => update({ hourly_rate: e.target.value })} aria-invalid={!!errorsFor("hourly_rate")} className="pl-12 tabular-nums" />
                            </div>
                            <FieldError errors={errorsFor("hourly_rate")} />
                        </Field>
                    </div>

                    {error && <p className="text-body font-medium text-destructive" role="alert">{error}</p>}

                    <div className="flex flex-col gap-3">
                        <Button type="submit" className="w-full" pending={pending === "save"} disabled={pending !== null}>
                            Continue to the dashboard
                        </Button>
                        <Button type="button" variant="ghost" className="w-full" pending={pending === "skip"} disabled={pending !== null} onClick={() => finish(null)}>
                            Skip for now
                        </Button>
                    </div>
                </form>
            </AuthShell>
        </AuthFrame>
    );
}
