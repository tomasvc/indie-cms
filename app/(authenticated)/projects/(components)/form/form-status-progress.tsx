import { Controller, useFormContext } from "react-hook-form"
import { FieldGroup, Field, FieldLabel, FieldTitle, FieldDescription, FieldError } from "@/components/ui/field"
import { ChoiceChips } from "@/components/choice-chips"
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from "./constants"
import type { ProjectFormValues } from "./types"
import { todayISO } from "@/lib/money"

/** Statuses where the work is still going: moving back to one of them reopens a finished project. */
const OPEN_STATUSES = new Set(["draft", "proposal", "active", "review", "on_hold"]);

export const FormStatusProgress = ({ taskProgress = null }: { taskProgress?: { done: number; total: number } | null }) => {
    const { control, getValues, setValue } = useFormContext<ProjectFormValues>();

    // The completed date follows the status: finishing records today (still editable under Timeline),
    // and reopening clears it, so a project is never "completed" without a date or open with one.
    const changeStatus = (next: ProjectFormValues["status"], onChange: (value: ProjectFormValues["status"]) => void) => {
        onChange(next);
        const completedDate = getValues("completedDate");
        if (next === "completed" && !completedDate) setValue("completedDate", todayISO(), { shouldDirty: true });
        if (OPEN_STATUSES.has(next) && completedDate) setValue("completedDate", "", { shouldDirty: true });
    };

    return (
        <FieldGroup className="max-w-2xl">
            <Controller
                control={control}
                name="status"
                render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                        <FieldLabel id="project-status-label">Status</FieldLabel>
                        <ChoiceChips labelledBy="project-status-label" value={field.value} onChange={(value) => changeStatus(value, field.onChange)} options={[...STATUS_OPTIONS]} invalid={fieldState.invalid} />
                        <FieldError errors={[fieldState.error]} />
                    </Field>
                )}
            />
            <Controller
                control={control}
                name="priority"
                render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                        <FieldLabel id="project-priority-label">Priority</FieldLabel>
                        <ChoiceChips labelledBy="project-priority-label" value={field.value} onChange={field.onChange} options={[...PRIORITY_OPTIONS]} invalid={fieldState.invalid} />
                        <FieldError errors={[fieldState.error]} />
                    </Field>
                )}
            />
            <Field>
                <FieldTitle>Progress</FieldTitle>
                <FieldDescription>
                    {taskProgress
                        ? `${taskProgress.done} of ${taskProgress.total} tasks done (${Math.round((100 * taskProgress.done) / taskProgress.total)}%). It moves as you tick tasks off.`
                        : "Progress comes from tasks. Add them on the project's Tasks tab and it fills in as you tick them off."}
                </FieldDescription>
            </Field>
        </FieldGroup>
    )
}
