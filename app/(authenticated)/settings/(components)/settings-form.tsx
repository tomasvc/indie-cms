"use client";

import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useRef, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, Laptop, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { DEFAULT_PAYMENT_TERMS_DAYS, DEFAULT_REVERSE_CHARGE_NOTE } from "@/lib/helpers/invoices";
import { withViewTransition } from "@/lib/motion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DemoResetButton } from "@/components/demo-reset-button";
import { Segmented } from "@/components/segmented";
import { panelClass, FormSection } from "@/components/workroom";
import { updateProfile, updatePassword } from "@/lib/actions/settings";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import { useFormAction } from "@/hooks/use-form-action";
import { useServerAction } from "@/hooks/use-server-action";
import { CURRENCY_OPTIONS, LANGUAGE_OPTIONS, TIMEZONE_OPTIONS } from "@/lib/constants/profile";
import { PALETTES } from "@/lib/palette";
import { usePalette } from "@/lib/use-palette";
import { profileSchema, type ProfileFormValues } from "@/lib/schemas/settings";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types";
import { AvatarUpload } from "./avatar-upload";

type SettingsFormProps = {
    profile: Profile | null;
    isDemo?: boolean;
};

function useSavedFlash() {
    const [saved, setSaved] = useState(false);
    const flash = () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };
    return [saved, flash] as const;
}

function SaveFeedback({ saved }: { saved: boolean }) {
    if (!saved) return null;
    return (
        <span className="animate-enter flex items-center gap-1.5 text-body font-semibold text-primary" role="status">
            <CheckIcon className="animate-check size-4" strokeWidth={2.5} aria-hidden />
            Saved
        </span>
    );
}

/**
 * One settings group: what it is and what it affects on the left, its fields on the right.
 * Groups are divided by rules inside a single panel rather than boxed one by one.
 */
function toProfileValues(profile: Profile | null): ProfileFormValues {
    return {
        full_name: profile?.full_name ?? "",
        company_name: profile?.company_name ?? "",
        address: profile?.address ?? "",
        avatar_url: profile?.avatar_url ?? "",
        hourly_rate: profile?.hourly_rate ?? 0,
        currency: (profile?.currency as ProfileFormValues["currency"]) ?? "USD",
        tax_id: profile?.tax_id ?? "",
        timezone: profile?.timezone ?? "",
        language: profile?.language ?? "",
        payment_details: profile?.payment_details ?? "",
        payment_terms_days: profile?.payment_terms_days ?? null,
        tax_label: profile?.tax_label ?? "",
        tax_rate: Number(profile?.tax_rate ?? 0),
        reverse_charge_note: profile?.reverse_charge_note ?? "",
    };
}

function ProfileForm({ profile }: { profile: Profile | null }) {
    const [isPending, startTransition] = useTransition();
    const [saved, flashSaved] = useSavedFlash();
    const [runUpdateProfile] = useServerAction(updateProfile);

    const form = useForm<ProfileFormValues>({
        resolver: zodResolver(profileSchema),
        defaultValues: toProfileValues(profile),
    });
    const { register, control, formState: { errors, isDirty } } = form;
    const currency = useWatch({ control, name: "currency" });

    const onSubmit = form.handleSubmit((values) =>
        startTransition(async () => {
            const result = await runUpdateProfile(values);
            if (result.ok) {
                form.reset(values);
                flashSaved();
            } else {
                applyServerErrors(form.setError, result);
            }
        })
    );

    return (
        <form onSubmit={onSubmit} noValidate>
            <UnsavedChangesGuard when={isDirty && !isPending} message="Your settings have changes that haven't been saved." />
            <FormSection first id="settings-invoices" title="On your invoices" note="Shown in the From block of every invoice you send.">
                <div className="grid gap-4 @md/page:grid-cols-2">
                    <Field className="gap-1.5" data-invalid={!!errors.full_name}>
                        <FieldLabel htmlFor="full_name">Your name</FieldLabel>
                        <Input id="full_name" autoComplete="name" {...register("full_name")} aria-invalid={!!errors.full_name} />
                        <FieldError errors={[errors.full_name]} />
                    </Field>
                    <Field className="gap-1.5" data-invalid={!!errors.company_name}>
                        <FieldLabel htmlFor="company_name">Business name</FieldLabel>
                        <Input id="company_name" autoComplete="organization" {...register("company_name")} aria-invalid={!!errors.company_name} />
                        <FieldError errors={[errors.company_name]} />
                    </Field>
                </div>
                <Field className="gap-1.5" data-invalid={!!errors.address}>
                    <FieldLabel htmlFor="address">Address</FieldLabel>
                    <Input id="address" autoComplete="street-address" {...register("address")} aria-invalid={!!errors.address} />
                    <FieldError errors={[errors.address]} />
                </Field>
                <Field className="gap-1.5 @md/page:max-w-[calc(50%-0.5rem)]" data-invalid={!!errors.tax_id}>
                    <FieldLabel htmlFor="tax_id">Tax ID or VAT number</FieldLabel>
                    <Input id="tax_id" {...register("tax_id")} aria-invalid={!!errors.tax_id} placeholder="Leave blank to leave it off" />
                    <FieldError errors={[errors.tax_id]} />
                </Field>
            </FormSection>

            <FormSection id="settings-payment" title="Getting paid" note="Printed on every invoice until it's paid, and the starting point for new invoices. A client's own terms and tax treatment come first.">
                <Field className="gap-1.5" data-invalid={!!errors.payment_details}>
                    <FieldLabel htmlFor="payment_details">How to pay</FieldLabel>
                    <Textarea
                        id="payment_details"
                        {...register("payment_details")}
                        aria-invalid={!!errors.payment_details}
                        placeholder="Bank, account name, and account number or IBAN. Or a payment link."
                        className="min-h-24 resize-y"
                    />
                    <FieldError errors={[errors.payment_details]} />
                </Field>
                <div className="grid gap-4 @md/page:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                    <Field className="gap-1.5" data-invalid={!!errors.payment_terms_days}>
                        <FieldLabel htmlFor="payment_terms_days">Payment terms</FieldLabel>
                        <div className="relative">
                            <Input
                                id="payment_terms_days"
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={365}
                                step={1}
                                {...register("payment_terms_days", { setValueAs: (v) => (v === "" || v === null ? null : Number(v)) })}
                                aria-invalid={!!errors.payment_terms_days}
                                aria-describedby="payment_terms_days-unit"
                                placeholder={String(DEFAULT_PAYMENT_TERMS_DAYS)}
                                className="pr-14 tabular-nums"
                            />
                            <span id="payment_terms_days-unit" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-body text-muted-foreground">days</span>
                        </div>
                        <FieldError errors={[errors.payment_terms_days]} />
                    </Field>
                    <Field className="gap-1.5" data-invalid={!!errors.tax_label}>
                        <FieldLabel htmlFor="tax_label">Tax name</FieldLabel>
                        <Input id="tax_label" {...register("tax_label")} aria-invalid={!!errors.tax_label} placeholder="VAT, GST or sales tax" />
                        <FieldError errors={[errors.tax_label]} />
                    </Field>
                    <Field className="gap-1.5" data-invalid={!!errors.tax_rate}>
                        <FieldLabel htmlFor="tax_rate">Tax rate</FieldLabel>
                        <div className="relative">
                            <Input
                                id="tax_rate"
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={100}
                                step="any"
                                {...register("tax_rate", { setValueAs: (v) => (v === "" || v === null ? 0 : Number(v)) })}
                                aria-invalid={!!errors.tax_rate}
                                placeholder="0"
                                className="pr-9 tabular-nums"
                            />
                            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-body text-muted-foreground" aria-hidden>%</span>
                        </div>
                        <FieldError errors={[errors.tax_rate]} />
                    </Field>
                </div>
                <p className="-mt-2 text-meta font-medium text-muted-foreground">
                    Leave the rate at 0 if you don&apos;t charge tax. Each client can be set to reverse charge or exempt on their page.
                </p>
                <Field className="gap-1.5" data-invalid={!!errors.reverse_charge_note}>
                    <FieldLabel htmlFor="reverse_charge_note">Reverse-charge statement</FieldLabel>
                    <Textarea
                        id="reverse_charge_note"
                        {...register("reverse_charge_note")}
                        aria-invalid={!!errors.reverse_charge_note}
                        placeholder={DEFAULT_REVERSE_CHARGE_NOTE}
                        className="min-h-16 resize-y"
                    />
                    <FieldDescription>Printed under the total on invoices to reverse-charge clients. Check the wording your tax office asks for.</FieldDescription>
                    <FieldError errors={[errors.reverse_charge_note]} />
                </Field>
            </FormSection>

            <FormSection id="settings-defaults" title="Defaults" note="New projects start with this rate and currency.">
                <div className="grid gap-4 @md/page:grid-cols-2">
                    <Field className="gap-1.5" data-invalid={!!errors.hourly_rate}>
                        <FieldLabel htmlFor="hourly_rate">Hourly rate</FieldLabel>
                        <div className="relative">
                            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-body text-muted-foreground" aria-hidden>
                                {currency}
                            </span>
                            <Input
                                id="hourly_rate"
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step={0.01}
                                {...register("hourly_rate", { valueAsNumber: true })}
                                aria-invalid={!!errors.hourly_rate}
                                className="pl-12 tabular-nums"
                            />
                        </div>
                        <FieldError errors={[errors.hourly_rate]} />
                    </Field>
                    <Controller
                        control={control}
                        name="currency"
                        render={({ field, fieldState }) => (
                            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="currency">Currency</FieldLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger id="currency" className="w-full" aria-invalid={fieldState.invalid}>
                                        <SelectValue placeholder="Choose a currency" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CURRENCY_OPTIONS.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError errors={[fieldState.error]} />
                            </Field>
                        )}
                    />
                </div>
            </FormSection>

            <FormSection id="settings-region" title="Region" note="Language sets how dates and amounts are written.">
                <div className="grid gap-4 @md/page:grid-cols-2">
                    <Controller
                        control={control}
                        name="language"
                        render={({ field, fieldState }) => (
                            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="language">Language</FieldLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger id="language" className="w-full" aria-invalid={fieldState.invalid}>
                                        <SelectValue placeholder="Choose a language" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {LANGUAGE_OPTIONS.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError errors={[fieldState.error]} />
                            </Field>
                        )}
                    />
                    <Controller
                        control={control}
                        name="timezone"
                        render={({ field, fieldState }) => (
                            <Field className="gap-1.5" data-invalid={fieldState.invalid}>
                                <FieldLabel htmlFor="timezone">Timezone</FieldLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger id="timezone" className="w-full" aria-invalid={fieldState.invalid}>
                                        <SelectValue placeholder="Choose a timezone" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {TIMEZONE_OPTIONS.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError errors={[fieldState.error]} />
                            </Field>
                        )}
                    />
                </div>
            </FormSection>

            <FormSection id="settings-photo" title="Photo" note="Shown beside your name in the sidebar.">
                <Field className="gap-1.5" data-invalid={!!errors.avatar_url}>
                    <FieldLabel className="sr-only">Photo</FieldLabel>
                    <Controller
                        control={control}
                        name="avatar_url"
                        render={({ field }) => (
                            <AvatarUpload value={field.value ?? ""} name={form.getValues("full_name")} onChange={(url) => field.onChange(url)} />
                        )}
                    />
                    <FieldError errors={[errors.avatar_url]} />
                </Field>
            </FormSection>

            {/* With unsaved changes the save row pins to the bottom of the screen, so a change at the top
                never means scrolling past every group to save; it reaches the panel's edges to cover the form */}
            <div
                className={cn(
                    "flex flex-wrap items-center justify-end gap-3 border-t py-5",
                    isDirty && "sticky bottom-0 z-10 -mx-[18px] bg-card px-[18px] py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] @2xl/page:-mx-[26px] @2xl/page:px-[26px]"
                )}
            >
                <FieldError className="mr-auto" errors={[errors.root?.server]} />
                {isDirty && !isPending && <span className="mr-auto text-body font-semibold text-muted-foreground">Unsaved changes</span>}
                <SaveFeedback saved={saved} />
                <Button type="submit" pending={isPending} disabled={!isDirty && !isPending}>
                    Save changes
                </Button>
            </div>
        </form>
    );
}

function PasswordForm() {
    const formRef = useRef<HTMLFormElement>(null);
    const [saved, flashSaved] = useSavedFlash();
    const { state, isPending, onSubmit, errors } = useFormAction(updatePassword, {
        onSuccess: () => {
            formRef.current?.reset();
            flashSaved();
        },
    });

    return (
        <form ref={formRef} onSubmit={onSubmit} noValidate>
            <FormSection id="settings-password" title="Password" note="At least 8 characters.">
                <div className="grid gap-4 @md/page:grid-cols-2">
                    <Field className="gap-1.5" data-invalid={!!errors("password")}>
                        <FieldLabel htmlFor="password">New password</FieldLabel>
                        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required aria-invalid={!!errors("password")} />
                        <FieldError errors={errors("password")} />
                    </Field>
                    <Field className="gap-1.5" data-invalid={!!errors("confirmPassword")}>
                        <FieldLabel htmlFor="confirmPassword">Type it again</FieldLabel>
                        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required aria-invalid={!!errors("confirmPassword")} />
                        <FieldError errors={errors("confirmPassword")} />
                    </Field>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                    {state.error && !state.fieldErrors && <FieldError className="mr-auto">{state.error}</FieldError>}
                    <SaveFeedback saved={saved} />
                    <Button type="submit" variant="outline" pending={isPending}>Change password</Button>
                </div>
            </FormSection>
        </form>
    );
}

function AppearanceSection() {
    const { theme, setTheme } = useTheme();
    const { palette, setPalette } = usePalette();
    const mode = (theme === "light" || theme === "dark" || theme === "system" ? theme : "system");

    return (
        <FormSection id="settings-appearance" title="Appearance" note="Saved on this device and applied right away.">
            <Field className="gap-2">
                <FieldLabel>Theme</FieldLabel>
                <Segmented
                    label="Theme"
                    surface="panel"
                    value={mode}
                    onChange={(value) => withViewTransition(() => setTheme(value))}
                    className="flex-wrap"
                    options={[
                        { value: "light", label: <><Sun className="size-4" aria-hidden />Light</> },
                        { value: "dark", label: <><Moon className="size-4" aria-hidden />Dark</> },
                        { value: "system", label: <><Laptop className="size-4" aria-hidden />Match system</> },
                    ]}
                />
            </Field>
            <Field className="gap-2">
                <FieldLabel>Palette</FieldLabel>
                <div role="group" aria-label="Palette" className="grid gap-2.5 @md/page:grid-cols-2 @2xl/page:grid-cols-3">
                    {PALETTES.map((option) => {
                        const selected = palette === option.id;
                        return (
                            <button
                                key={option.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setPalette(option.id)}
                                className={cn(
                                    "flex min-h-11 items-center gap-3 rounded-control border px-3.5 py-2.5 text-left text-body font-semibold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                                    selected
                                        ? "border-primary bg-wr-tile text-foreground"
                                        : "border-border bg-card text-muted-foreground hover:bg-wr-tile/60 hover:text-foreground"
                                )}
                            >
                                <span className="inline-flex shrink-0 items-center -space-x-1" aria-hidden>
                                    {option.swatches.map((swatch) => (
                                        <span
                                            key={swatch}
                                            className="size-4 rounded-full ring-2 ring-card"
                                            style={{ backgroundColor: swatch }}
                                        />
                                    ))}
                                </span>
                                <span className="truncate">{option.label}</span>
                                {selected && <CheckIcon className="ml-auto size-4 shrink-0 text-primary" strokeWidth={2.5} aria-hidden />}
                            </button>
                        );
                    })}
                </div>
            </Field>
        </FormSection>
    );
}

export function SettingsForm({ profile, isDemo = false }: SettingsFormProps) {
    return (
        <div className={cn(panelClass, "pt-2 pb-2 @2xl/page:pt-3")}>
            <ProfileForm profile={profile} />
            <AppearanceSection />
            {isDemo ? (
                <FormSection id="settings-demo" title="Demo workspace" note="This demo has no password and is deleted after 24 hours. Add your email to keep it as your account, with everything in it.">
                    <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm">
                            <Link href="/auth/sign-up">Keep this workspace</Link>
                        </Button>
                        <DemoResetButton />
                    </div>
                </FormSection>
            ) : (
                <PasswordForm />
            )}
        </div>
    );
}
