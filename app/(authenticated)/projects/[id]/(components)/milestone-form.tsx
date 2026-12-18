"use client";

import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { money } from "@/components/workroom";
import { useFormAction } from "@/hooks/use-form-action";
import { createMilestone, updateMilestone } from "@/lib/actions/milestones";
import type { Milestone } from "@/types";

/**
 * Add or edit a milestone. On a fixed fee it can carry part of the fee; the note under the amount
 * says how much of the fee is still to place, so the schedule adds up.
 */
export function MilestoneForm({ projectId, milestone, billsFee, unscheduled, currency, locale, onDone }: {
    projectId: string;
    milestone?: Milestone;
    /** A fixed fee: the milestone can carry an amount. */
    billsFee: boolean;
    /** Fee not yet placed on a milestone, excluding this one's own amount. */
    unscheduled: number;
    currency: string;
    locale: string;
    onDone: () => void;
}) {
    const isEdit = !!milestone;
    const { state, isPending, onSubmit, errors } = useFormAction(isEdit ? updateMilestone : createMilestone, { onSuccess: onDone });
    const prefix = isEdit ? "edit-milestone" : "new-milestone";

    return (
        <form onSubmit={onSubmit} noValidate>
            <input type="hidden" name="project_id" value={projectId} />
            {milestone && <input type="hidden" name="id" value={milestone.id} />}
            <DialogHeader>
                <DialogTitle>{isEdit ? "Edit milestone" : "New milestone"}</DialogTitle>
                <DialogDescription>
                    A checkpoint the work leads up to, like a sign-off or a launch. Tasks can belong to it.
                </DialogDescription>
            </DialogHeader>
            <FieldGroup className="gap-4 py-4">
                <Field data-invalid={!!errors("title")}>
                    <FieldLabel htmlFor={`${prefix}-title`}>Name</FieldLabel>
                    <Input id={`${prefix}-title`} name="title" defaultValue={milestone?.title} placeholder="e.g. Design sign-off" maxLength={120} required aria-invalid={!!errors("title")} />
                    <FieldError errors={errors("title")} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field data-invalid={!!errors("due_date")}>
                        <FieldLabel htmlFor={`${prefix}-date`}>
                            Date <span className="font-medium text-muted-foreground">Optional</span>
                        </FieldLabel>
                        <Input id={`${prefix}-date`} name="due_date" type="date" defaultValue={milestone?.due_date ?? ""} aria-invalid={!!errors("due_date")} />
                        <FieldError errors={errors("due_date")} />
                    </Field>
                    {billsFee && (
                        <Field data-invalid={!!errors("amount")}>
                            <FieldLabel htmlFor={`${prefix}-amount`}>
                                Part of the fee <span className="font-medium text-muted-foreground">Optional</span>
                            </FieldLabel>
                            <div className="relative">
                                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-body font-semibold text-muted-foreground" aria-hidden>
                                    {currency}
                                </span>
                                <Input
                                    id={`${prefix}-amount`}
                                    name="amount"
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    step="any"
                                    defaultValue={milestone?.amount ?? ""}
                                    aria-invalid={!!errors("amount")}
                                    aria-describedby={`${prefix}-amount-note`}
                                    className="pl-14 tabular-nums"
                                />
                            </div>
                            <FieldDescription id={`${prefix}-amount-note`}>
                                {unscheduled > 0
                                    ? `${money(unscheduled, currency, locale)} of the fee isn't on a milestone yet.`
                                    : unscheduled < 0
                                      ? `The milestones already add up to ${money(-unscheduled, currency, locale)} more than the fee.`
                                      : "The fee is fully placed on milestones."}
                            </FieldDescription>
                            <FieldError errors={errors("amount")} />
                        </Field>
                    )}
                </div>
                {state.error && !state.fieldErrors && <FieldError>{state.error}</FieldError>}
            </FieldGroup>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
                <Button type="submit" disabled={isPending} pending={isPending}>
                    {isEdit ? (isPending ? "Saving…" : "Save changes") : isPending ? "Adding…" : "Add milestone"}
                </Button>
            </DialogFooter>
        </form>
    );
}
