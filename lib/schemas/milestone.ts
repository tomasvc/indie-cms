import { z } from "zod";
import { id, optionalDate, requiredText } from "./common";

export const milestoneCreateSchema = z.object({
    project_id: id("Project"),
    title: requiredText("Name", 120),
    due_date: optionalDate("Date"),
    /** Its slice of the fee; blank for a checkpoint that isn't billed on its own. */
    amount: z.preprocess(
        (value) => (value === "" || value == null ? undefined : Number(value)),
        z.number({ error: "Amount must be a number" }).positive("Amount must be more than zero").max(100_000_000, "Amount looks too high").optional(),
    ),
});

export const milestoneUpdateSchema = milestoneCreateSchema.extend({ id: id("Milestone") });

export const milestoneReachedSchema = z.object({
    id: id("Milestone"),
    project_id: id("Project"),
    /** The day it was reached; null marks it not reached. */
    reached_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date").nullable(),
});

export type MilestoneCreateValues = z.infer<typeof milestoneCreateSchema>;
