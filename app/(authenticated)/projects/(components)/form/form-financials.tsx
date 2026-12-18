import { Controller, useFormContext, useWatch } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { FieldGroup, Field, FieldLabel, FieldError, FieldDescription } from "@/components/ui/field"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { ChoiceChips } from "@/components/choice-chips"
import { formatMoney } from "@/lib/helpers/format"
import { cn } from "@/lib/utils"
import { CURRENCIES } from "./constants"
import type { ProjectFormValues } from "./types"

const finite = (n: number) => (Number.isFinite(n) ? n : 0);

export const FormFinancials = ({ businessCurrency, businessRate = 0 }: { businessCurrency: string; businessRate?: number }) => {
    const { register, setValue, control, formState: { errors } } = useFormContext<ProjectFormValues>();
    const [currency, value, budget, billingType] = useWatch({ control, name: ["currency", "value", "budget", "billingType"] });
    // Overview's "margin" is (fee − time-cost) ÷ fee, so this is the margin left if the whole budget is used
    const marginAtBudget = finite(value) > 0 && finite(budget) > 0
        ? Math.round(((finite(value) - finite(budget)) / finite(value)) * 100)
        : null;

    return (
        <FieldGroup className="max-w-2xl">
            <Controller
                control={control}
                name="billingType"
                render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                        <FieldLabel id="project-billing-label">How you bill this project</FieldLabel>
                        <ChoiceChips
                            labelledBy="project-billing-label"
                            value={field.value}
                            onChange={field.onChange}
                            options={[{ value: "fixed", label: "Fixed fee" }, { value: "hourly", label: "Hourly" }]}
                        />
                        <FieldError errors={[fieldState.error]} />
                    </Field>
                )}
            />
            <div className="grid gap-4 @md/page:grid-cols-2">
                <Controller
                    control={control}
                    name="currency"
                    render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                            <FieldLabel htmlFor="project-currency">Currency</FieldLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger id="project-currency" className="w-full" aria-invalid={fieldState.invalid}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {CURRENCIES.map((c) => (
                                        <SelectItem key={c} value={c}>{c}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {currency !== businessCurrency && (
                                <FieldDescription>
                                    Your default is {businessCurrency}.{" "}
                                    <button
                                        type="button"
                                        onClick={() => setValue("currency", businessCurrency, { shouldDirty: true, shouldValidate: true })}
                                        className="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                                    >
                                        Use {businessCurrency}
                                    </button>
                                </FieldDescription>
                            )}
                            <FieldError errors={[fieldState.error]} />
                        </Field>
                    )}
                />
                <Field data-invalid={!!errors.hourlyRate}>
                    <FieldLabel htmlFor="project-hourly-rate">{billingType === "hourly" ? "Hourly rate" : "Value of an hour"}</FieldLabel>
                    <MoneyInput
                        id="project-hourly-rate"
                        currency={currency}
                        invalid={!!errors.hourlyRate}
                        placeholder={billingType === "hourly" ? undefined : currency === businessCurrency && businessRate > 0 ? String(businessRate) : undefined}
                        {...register("hourlyRate", { setValueAs: (v) => (v === "" || v === null ? 0 : Number(v)) })}
                    />
                    <FieldDescription>
                        {billingType === "hourly"
                            ? "What you bill for each hour. Time you log starts at this rate."
                            : currency === businessCurrency && businessRate > 0
                                ? `Optional. Values your time against the fee; blank uses your default rate.`
                                : `Optional. Values your time against the fee, in ${currency}.`}
                    </FieldDescription>
                    <FieldError errors={[errors.hourlyRate]} />
                </Field>
            </div>
            <div className="grid gap-4 @md/page:grid-cols-2">
                <Field data-invalid={!!errors.value}>
                    <FieldLabel htmlFor="project-value">{billingType === "hourly" ? "Estimated total" : "Fee"}</FieldLabel>
                    <MoneyInput id="project-value" currency={currency} invalid={!!errors.value} {...register("value", { valueAsNumber: true })} />
                    <FieldDescription>
                        {billingType === "hourly" ? "Optional. What you expect to bill in total." : "What you'll charge the client in total."}
                    </FieldDescription>
                    <FieldError errors={[errors.value]} />
                </Field>
                <Field data-invalid={!!errors.budget}>
                    <FieldLabel htmlFor="project-budget">Time budget</FieldLabel>
                    <MoneyInput id="project-budget" currency={currency} invalid={!!errors.budget} {...register("budget", { valueAsNumber: true })} />
                    <FieldDescription>Optional. The most your logged time (hours × rate) should cost.</FieldDescription>
                    <FieldError errors={[errors.budget]} />
                </Field>
            </div>
            {marginAtBudget !== null && (
                <p className="text-body font-medium text-muted-foreground" aria-live="polite">
                    If you use the whole time budget, you keep{" "}
                    <span className={cn("font-bold", marginAtBudget < 0 ? "text-wr-late" : "text-foreground")}>{marginAtBudget}%</span>{" "}
                    of the fee ({formatMoney(finite(value) - finite(budget), currency)}).
                </p>
            )}
        </FieldGroup>
    )
}

/** A number field with its currency code set inside the left edge, at the standard 44px height. */
const MoneyInput = ({ currency, invalid, className, ...props }: { currency: string; invalid: boolean } & React.ComponentProps<typeof Input>) => (
    <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-body font-semibold text-muted-foreground" aria-hidden>
            {currency}
        </span>
        <Input type="number" inputMode="decimal" min={0} step="any" aria-invalid={invalid} className={cn("pl-14 tabular-nums", className)} {...props} />
    </div>
);
