import { useFormContext, useWatch } from "react-hook-form"
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { differenceInCalendarDays, isValid, parseISO, startOfDay } from "date-fns"
import type { ProjectFormValues } from "./types"

const toDate = (value: string) => {
    const date = value ? parseISO(value) : null;
    return date && isValid(date) ? date : null;
};

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** How the due date reads from today: the one thing the preview bar used to say. */
function dueNote(due: Date | null, completed: string) {
    if (!due || completed) return null;
    const left = differenceInCalendarDays(due, startOfDay(new Date()));
    if (left > 0) return `${days(left)} from today.`;
    if (left === 0) return "Due today.";
    return `${days(-left)} ago. The project shows as overdue.`;
}

export const FormTimeline = () => {
    const { register, control, formState: { errors } } = useFormContext<ProjectFormValues>();
    const [dueDate, completedDate] = useWatch({ control, name: ["dueDate", "completedDate"] });
    const note = dueNote(toDate(dueDate), completedDate);

    return (
        <FieldGroup className="max-w-2xl">
            <div className="grid gap-4 @md/page:grid-cols-2">
                <Field data-invalid={!!errors.startDate}>
                    <FieldLabel htmlFor="project-start-date">Start date</FieldLabel>
                    <Input
                        id="project-start-date"
                        type="date"
                        {...register("startDate", { deps: ["dueDate", "completedDate"] })}
                        aria-invalid={!!errors.startDate}
                    />
                    <FieldError errors={[errors.startDate]} />
                </Field>
                <Field data-invalid={!!errors.dueDate}>
                    <FieldLabel htmlFor="project-due-date">Due date</FieldLabel>
                    <Input
                        id="project-due-date"
                        type="date"
                        {...register("dueDate")}
                        aria-invalid={!!errors.dueDate}
                        aria-describedby={note ? "project-due-note" : undefined}
                    />
                    {note && <FieldDescription id="project-due-note">{note}</FieldDescription>}
                    <FieldError errors={[errors.dueDate]} />
                </Field>
            </div>
            <Field data-invalid={!!errors.completedDate} className="@md/page:max-w-[calc(50%-0.5rem)]">
                <FieldLabel htmlFor="project-completed-date">Completed date</FieldLabel>
                <Input
                    id="project-completed-date"
                    type="date"
                    {...register("completedDate")}
                    aria-invalid={!!errors.completedDate}
                    aria-describedby="project-completed-note"
                />
                <FieldDescription id="project-completed-note">Leave blank while the work is in progress.</FieldDescription>
                <FieldError errors={[errors.completedDate]} />
            </Field>
        </FieldGroup>
    )
}
