"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Milestone, Task, TaskStatus } from "@/types";
import { sortMilestones } from "@/lib/helpers/milestones";
import { createTask, updateTask } from "@/lib/actions/tasks";
import { useFormAction } from "@/hooks/use-form-action";
import { todayISO } from "@/lib/money";

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
    { value: "todo", label: "To do" },
    { value: "in_progress", label: "In progress" },
    { value: "done", label: "Done" },
];

/** Radix Select can't hold an empty value; this stands for "none" and submits as blank. */
const NONE = "none";

const PRIORITY_OPTIONS = [
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
] as const;

export function TaskForm({
    projectId,
    task,
    tasks = [],
    milestones = [],
    onDone,
}: {
    projectId: string;
    task?: Task;
    /** The project's other tasks, for "Waits on". */
    tasks?: Task[];
    milestones?: Milestone[];
    onDone: () => void;
}) {
    const isEdit = !!task;
    const { state, isPending, onSubmit, errors } = useFormAction(isEdit ? updateTask : createTask, {
        onSuccess: onDone,
    });
    const idPrefix = isEdit ? "edit-task" : "new-task";
    const [status, setStatus] = useState<TaskStatus>(task?.status ?? "todo");
    const [milestoneId, setMilestoneId] = useState(task?.milestone_id ?? NONE);
    const [blockedBy, setBlockedBy] = useState(task?.blocked_by ?? NONE);
    // Any other task can be waited on; a finished one only if it's already the blocker
    // A task can't wait on anything that already waits on it, directly or down a chain
    const waitingOnThis = new Set<string>();
    if (task) {
        let frontier = [task.id];
        while (frontier.length) {
            const next = tasks.filter((other) => other.blocked_by && frontier.includes(other.blocked_by) && !waitingOnThis.has(other.id)).map((other) => other.id);
            next.forEach((id) => waitingOnThis.add(id));
            frontier = next;
        }
    }
    const blockers = tasks.filter((other) => other.id !== task?.id && !waitingOnThis.has(other.id) && (other.status !== "done" || other.id === task?.blocked_by));

    return (
        <form onSubmit={onSubmit} noValidate>
            <input type="hidden" name="project_id" value={projectId} />
            {task && <input type="hidden" name="id" value={task.id} />}
            <DialogHeader>
                <DialogTitle>{isEdit ? "Edit task" : "New task"}</DialogTitle>
                <DialogDescription>
                    {isEdit ? "Update its details, its milestone, or what it waits on." : "Only the title is required."}
                </DialogDescription>
            </DialogHeader>
            <FieldGroup className="gap-4 py-4">
                <Field data-invalid={!!errors("title")}>
                    <FieldLabel htmlFor={`${idPrefix}-title`}>Title</FieldLabel>
                    <Input
                        id={`${idPrefix}-title`}
                        name="title"
                        defaultValue={task?.title}
                        placeholder="e.g. Review design mockups"
                        required
                        aria-invalid={!!errors("title")}
                    />
                    <FieldError errors={errors("title")} />
                </Field>
                <Field data-invalid={!!errors("description")}>
                    <FieldLabel htmlFor={`${idPrefix}-description`}>Description</FieldLabel>
                    <Textarea
                        id={`${idPrefix}-description`}
                        name="description"
                        defaultValue={task?.description}
                        placeholder="Optional details"
                        className="min-h-[80px]"
                        aria-invalid={!!errors("description")}
                    />
                    <FieldError errors={errors("description")} />
                </Field>
                {task && (
                    <Field data-invalid={!!errors("status")}>
                        <FieldLabel htmlFor={`${idPrefix}-status`}>Status</FieldLabel>
                        <Select name="status" value={status} onValueChange={(value) => setStatus(value as TaskStatus)}>
                            <SelectTrigger id={`${idPrefix}-status`} aria-invalid={!!errors("status")}>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {STATUS_OPTIONS.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError errors={errors("status")} />
                    </Field>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field data-invalid={!!errors("due_date")}>
                        <FieldLabel htmlFor={`${idPrefix}-due-date`}>
                            Due date <span className="font-medium text-muted-foreground">Optional</span>
                        </FieldLabel>
                        <Input
                            id={`${idPrefix}-due-date`}
                            name="due_date"
                            type="date"
                            defaultValue={task?.due_date?.split("T")[0] ?? ""}
                            aria-invalid={!!errors("due_date")}
                        />
                        <FieldError errors={errors("due_date")} />
                    </Field>
                    {status === "done" && (
                        <Field data-invalid={!!errors("completed_date")}>
                            <FieldLabel htmlFor={`${idPrefix}-completed-date`}>Finished on</FieldLabel>
                            <Input
                                id={`${idPrefix}-completed-date`}
                                name="completed_date"
                                type="date"
                                defaultValue={task?.completed_date?.split("T")[0] ?? todayISO()}
                                aria-invalid={!!errors("completed_date")}
                            />
                            <FieldError errors={errors("completed_date")} />
                        </Field>
                    )}
                </div>
                {milestones.length > 0 && (
                    <Field data-invalid={!!errors("milestone_id")}>
                        <FieldLabel htmlFor={`${idPrefix}-milestone`}>Milestone</FieldLabel>
                        <input type="hidden" name="milestone_id" value={milestoneId === NONE ? "" : milestoneId} />
                        <Select value={milestoneId} onValueChange={setMilestoneId}>
                            <SelectTrigger id={`${idPrefix}-milestone`} aria-invalid={!!errors("milestone_id")}>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={NONE}>No milestone</SelectItem>
                                {sortMilestones(milestones).map((milestone) => (
                                    <SelectItem key={milestone.id} value={milestone.id}>{milestone.title}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError errors={errors("milestone_id")} />
                    </Field>
                )}
                <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_9rem]">
                    {blockers.length > 0 ? (
                        <Field data-invalid={!!errors("blocked_by")}>
                            <FieldLabel htmlFor={`${idPrefix}-blocked-by`}>
                                Waits on <span className="font-medium text-muted-foreground">Optional</span>
                            </FieldLabel>
                            <input type="hidden" name="blocked_by" value={blockedBy === NONE ? "" : blockedBy} />
                            <Select value={blockedBy} onValueChange={setBlockedBy}>
                                <SelectTrigger id={`${idPrefix}-blocked-by`} aria-invalid={!!errors("blocked_by")} className="min-w-0 [&>span]:truncate">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value={NONE}>Nothing</SelectItem>
                                    {blockers.map((other) => (
                                        <SelectItem key={other.id} value={other.id}>{other.title}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldError errors={errors("blocked_by")} />
                        </Field>
                    ) : (
                        <input type="hidden" name="blocked_by" value="" />
                    )}
                    <Field data-invalid={!!errors("estimated_hours")} className={blockers.length === 0 ? "sm:col-start-2" : undefined}>
                        <FieldLabel htmlFor={`${idPrefix}-estimate`}>
                            Estimate <span className="font-medium text-muted-foreground">Optional</span>
                        </FieldLabel>
                        <div className="relative">
                            <Input
                                id={`${idPrefix}-estimate`}
                                name="estimated_hours"
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step="any"
                                defaultValue={Number(task?.estimated_hours) > 0 ? task?.estimated_hours : ""}
                                aria-invalid={!!errors("estimated_hours")}
                                aria-describedby={`${idPrefix}-estimate-note`}
                                className="pr-9 tabular-nums"
                            />
                            <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-body font-semibold text-muted-foreground" aria-hidden>h</span>
                        </div>
                        <FieldError errors={errors("estimated_hours")} />
                    </Field>
                </div>
                <p id={`${idPrefix}-estimate-note`} className="-mt-2 text-meta font-medium text-muted-foreground">
                    Bigger tasks count for more of the project&apos;s progress.
                </p>
                <Field data-invalid={!!errors("priority")}>
                    <FieldLabel htmlFor={`${idPrefix}-priority`}>Priority</FieldLabel>
                    <Select name="priority" defaultValue={task?.priority ?? "medium"}>
                        <SelectTrigger id={`${idPrefix}-priority`} aria-invalid={!!errors("priority")}>
                            <SelectValue placeholder="Priority" />
                        </SelectTrigger>
                        <SelectContent>
                            {PRIORITY_OPTIONS.map((p) => (
                                <SelectItem key={p.value} value={p.value}>
                                    {p.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <FieldError errors={errors("priority")} />
                </Field>
                {state.error && !state.fieldErrors && <FieldError>{state.error}</FieldError>}
            </FieldGroup>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isPending} pending={isPending}>
                    {isEdit
                        ? isPending ? "Saving…" : "Save changes"
                        : isPending ? "Adding…" : "Add task"}
                </Button>
            </DialogFooter>
        </form>
    );
}
