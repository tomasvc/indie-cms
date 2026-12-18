import { z } from "zod";
import { formNumber, id, optionalDate, optionalId, optionalText, requiredText } from "./common";
import { PRIORITIES } from "./project";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;

export const taskStatusSchema = z.enum(TASK_STATUSES, { error: "Choose a status" });

export const taskCreateSchema = z.object({
    project_id: id("Project"),
    title: requiredText("Title", 200),
    description: optionalText("Description", 2000),
    due_date: optionalDate("Due date"),
    priority: z.enum(PRIORITIES, { error: "Choose a priority" }),
    milestone_id: optionalId("Milestone").optional().default(""),
    blocked_by: optionalId("Task").optional().default(""),
    /** Hours the work should take; weights the project's progress. Blank is no estimate. */
    estimated_hours: formNumber(z.number({ error: "Estimate must be a number" }).min(0, "Estimate can't be negative").max(10_000, "Estimate looks too high"), 0),
});

export const taskUpdateSchema = taskCreateSchema.extend({
    id: id("Task"),
    status: taskStatusSchema,
    /** When a done task was finished; blank records today. Ignored for open tasks. */
    completed_date: optionalDate("Completed date").optional(),
});

/** Tick several tasks off at once, on the day they were finished. */
export const tasksCompleteSchema = z.object({
    project_id: id("Project"),
    ids: z.array(id("Task")).min(1, "Choose at least one task").max(500),
    completed_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the day they were finished"),
});
