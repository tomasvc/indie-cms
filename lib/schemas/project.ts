import { z } from "zod";
import { normalizeColour } from "../colour";
import { amount, formCheckbox, formNumber, id, isOnOrAfter, optionalDate, optionalId, optionalText, requiredText } from "./common";

export const PROJECT_STATUSES = ["proposal", "active", "on_hold", "review", "completed", "archived", "draft"] as const;
export const PRIORITIES = ["low", "medium", "high"] as const;
export const BILLING_TYPES = ["fixed", "hourly"] as const;

export const projectStatusSchema = z.enum(PROJECT_STATUSES, { error: "Choose a valid status" });

const hours = (label: string) => amount(label).max(100_000, `${label} looks too high`);

export const projectFormSchema = z
    .object({
        title: requiredText("Title", 120),
        description: optionalText("Description", 2000),
        /** What the fee doesn't cover. */
        outOfScope: optionalText("Out of scope", 4000),
        /** Why the fee or dates changed; recorded with the change, then cleared. */
        changeReason: optionalText("Reason", 500).optional(),
        category: optionalText("Category", 60),
        /** Saved as OKLCH; a pasted hex is converted. */
        color: z
            .string()
            .refine((value) => normalizeColour(value) !== null, "Use a colour like oklch(0.48 0.07 167), or a hex like #2f6b55")
            .transform((value) => normalizeColour(value) ?? value),
        tags: optionalText("Tags", 500),
        status: projectStatusSchema,
        priority: z.enum(PRIORITIES, { error: "Choose a priority" }),
        currency: z.string().regex(/^[A-Z]{3}$/, "Choose a currency"),
        billingType: z.enum(BILLING_TYPES, { error: "Choose how you bill this project" }),
        hourlyRate: amount("Hourly rate"),
        value: amount("Project value"),
        budget: amount("Budget"),
        estimatedHours: hours("Estimated hours"),
        startDate: optionalDate("Start date"),
        dueDate: optionalDate("Due date"),
        completedDate: optionalDate("Completed date"),
        clientId: optionalId("Client"),
    })
    .refine((v) => v.billingType !== "hourly" || v.hourlyRate > 0, {
        error: "Enter your hourly rate for this project",
        path: ["hourlyRate"],
    })
    .refine((v) => isOnOrAfter(v.dueDate, v.startDate), {
        error: "Due date must be on or after the start date",
        path: ["dueDate"],
    })
    .refine((v) => isOnOrAfter(v.completedDate, v.startDate), {
        error: "Completed date must be on or after the start date",
        path: ["completedDate"],
    });

export type ProjectFormValues = z.infer<typeof projectFormSchema>;

/** Scope, edited in place on the project's Overview. */
export const projectScopeSchema = z.object({
    id: id("Project"),
    description: optionalText("What's included", 2000),
    out_of_scope: optionalText("Out of scope", 4000),
});

/** The closing checklist. A write-off settles fee that won't be invoiced. */
export const closeProjectSchema = z
    .object({
        id: id("Project"),
        completed_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the day it finished"),
        finish_open_tasks: formCheckbox,
        write_off: formCheckbox,
        write_off_amount: formNumber(z.number({ error: "Amount must be a number" }).min(0, "Amount can't be negative"), 0),
        // Only on the form while "Write it off" is ticked, so absent means empty
        write_off_reason: optionalText("Reason", 500).default(""),
    })
    .refine((v) => !v.write_off || v.write_off_amount > 0, { error: "Enter the amount to write off", path: ["write_off_amount"] })
    .refine((v) => !v.write_off || v.write_off_reason.length > 0, { error: "Say why, for the record", path: ["write_off_reason"] });
