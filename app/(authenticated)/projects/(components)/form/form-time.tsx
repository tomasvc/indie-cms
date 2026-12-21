import { useFormContext, useWatch } from "react-hook-form"
import { FieldGroup, Field, FieldLabel, FieldTitle, FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import type { ProjectFormValues } from "./types"
import { emptyAsZero } from "./constants"

const finite = (n: number) => (Number.isFinite(n) ? n : 0);

export const FormTime = ({ loggedHours = 0 }: { loggedHours?: number }) => {
    const { register, control, formState: { errors } } = useFormContext<ProjectFormValues>();
    const estimated = finite(useWatch({ control, name: "estimatedHours" }));
    const logged = finite(loggedHours);
    const timeBurnPct = estimated > 0 ? Math.min(100, (logged / estimated) * 100) : 0;

    return (
        <div className="max-w-2xl space-y-6">
            <FieldGroup>
                <div className="grid gap-4 @md/page:grid-cols-2">
                    <Field data-invalid={!!errors.estimatedHours}>
                        <FieldLabel htmlFor="project-estimated-hours">Estimated hours</FieldLabel>
                        <div className="relative">
                            <Input
                                id="project-estimated-hours"
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step="any"
                                {...register("estimatedHours", { setValueAs: emptyAsZero })}
                                aria-invalid={!!errors.estimatedHours}
                                className="pr-9 tabular-nums"
                            />
                            <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-body font-semibold text-muted-foreground" aria-hidden>h</span>
                        </div>
                        <FieldError errors={[errors.estimatedHours]} />
                    </Field>
                    <Field>
                        <FieldTitle>Logged hours</FieldTitle>
                        <p className="text-title font-bold tabular-nums">{logged}h</p>
                        <p className="text-meta font-medium text-muted-foreground">
                            Counted from time entries. Saving this form does not change them.
                        </p>
                    </Field>
                </div>
                <Field>
                    <FieldTitle id="project-time-burn">Time burn</FieldTitle>
                    <div className="flex items-center gap-3">
                        <Progress value={timeBurnPct} aria-labelledby="project-time-burn" className="h-2 flex-1" />
                        <span className="text-body font-medium whitespace-nowrap text-muted-foreground tabular-nums">
                            {logged}h / {estimated}h ({Math.round(timeBurnPct)}%)
                        </span>
                    </div>
                </Field>
            </FieldGroup>
        </div>
    )
}
