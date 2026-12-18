"use client";

import { useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { headerActionClass, pageTitleClass, panelClass } from "@/components/workroom";
import { completeOnboarding } from "@/lib/actions/onboarding";
import { errorsFor as fieldErrorsFor, toFieldErrors, type FieldErrors } from "@/lib/forms/action-state";
import { CURRENCY_OPTIONS } from "@/lib/constants/profile";
import { formatMoney } from "@/lib/money";
import { userQuery } from "@/lib/queries/account";
import { onboardingSchema, type OnboardingValues } from "@/lib/schemas/settings";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { cn } from "@/lib/utils";

type Draft = Omit<OnboardingValues, "hourly_rate"> & { hourly_rate: string };

const noopSubscribe = () => () => {};

/**
 * First run is one screen: the details every invoice carries, with a preview of the invoice's
 * From block filling in as they're typed. Everything can be skipped and changed later in Settings.
 */
export function OnboardingFlow() {
    // The rail asks for the user too, so the cache can be warm before this subtree hydrates.
    // Read it only once hydrated, or the preview's server HTML and first client render disagree.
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

    const rate = Number(details.hourly_rate);

    return (
        <div className="grid w-full max-w-5xl gap-8 py-4 @4xl/page:grid-cols-[minmax(0,1fr)_22rem] @4xl/page:gap-12 @4xl/page:py-10">
            <UnsavedChangesGuard when={draft !== null && pending === null} />
            <form onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-6">
                <header className="grid gap-2">
                    <h1 className={pageTitleClass}>Set up your invoices</h1>
                    <p className="max-w-lg text-title leading-relaxed font-medium text-muted-foreground">
                        These appear on every invoice you send. You can change them later in Settings.
                    </p>
                </header>

                <div className="grid gap-4 @md/page:grid-cols-2">
                    <Field className="gap-1.5" data-invalid={!!errorsFor("full_name")}>
                        <FieldLabel htmlFor="full_name">Your name</FieldLabel>
                        <Input id="full_name" autoComplete="name" value={details.full_name} onChange={(e) => update({ full_name: e.target.value })} aria-invalid={!!errorsFor("full_name")} />
                        <FieldError errors={errorsFor("full_name")} />
                    </Field>
                    <Field className="gap-1.5" data-invalid={!!errorsFor("company_name")}>
                        <FieldLabel htmlFor="company_name">Business name</FieldLabel>
                        <Input id="company_name" autoComplete="organization" placeholder="Optional" value={details.company_name} onChange={(e) => update({ company_name: e.target.value })} aria-invalid={!!errorsFor("company_name")} />
                        <FieldError errors={errorsFor("company_name")} />
                    </Field>
                    <Field className="gap-1.5" data-invalid={!!errorsFor("currency")}>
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
                    <Field className="gap-1.5" data-invalid={!!errorsFor("hourly_rate")}>
                        <FieldLabel htmlFor="hourly_rate">Hourly rate</FieldLabel>
                        <div className="relative">
                            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-body text-muted-foreground" aria-hidden>{details.currency}</span>
                            <Input id="hourly_rate" type="number" inputMode="decimal" min={0} step={1} placeholder="Optional" value={details.hourly_rate} onChange={(e) => update({ hourly_rate: e.target.value })} aria-invalid={!!errorsFor("hourly_rate")} className="pl-12 tabular-nums" />
                        </div>
                        <FieldError errors={errorsFor("hourly_rate")} />
                    </Field>
                </div>

                {error && <p className="text-body font-medium text-destructive" role="alert">{error}</p>}

                <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" className={headerActionClass} pending={pending === "save"} disabled={pending !== null}>
                        Continue to the dashboard
                    </Button>
                    <Button type="button" variant="ghost" className={headerActionClass} pending={pending === "skip"} disabled={pending !== null} onClick={() => finish(null)}>
                        Skip for now
                    </Button>
                </div>
            </form>

            {/* The From block of an invoice, as these answers will print */}
            <aside aria-label="Preview" className="self-start">
                <p className="mb-2 text-meta font-semibold text-muted-foreground">On your invoices</p>
                <div className={cn(panelClass, "pb-6 @2xl/page:pb-6")}>
                    <p className="text-meta font-medium text-muted-foreground">From</p>
                    <p className={cn("mt-1 text-title font-bold", !(details.company_name || details.full_name) && "text-muted-foreground")}>
                        {details.company_name || details.full_name || "Your business"}
                    </p>
                    {details.company_name && details.full_name && <p className="text-body font-medium text-muted-foreground">{details.full_name}</p>}
                    {user?.email && <p className="text-body font-medium text-muted-foreground">{user.email}</p>}
                    <div className="mt-5 flex items-baseline justify-between gap-3 border-t pt-4">
                        <span className="text-meta font-medium text-muted-foreground">Rate</span>
                        <span className="text-title font-bold tabular-nums">
                            {rate > 0 ? `${formatMoney(rate, details.currency, "en")} / hour` : "Set per project"}
                        </span>
                    </div>
                </div>
            </aside>
        </div>
    );
}
