import { z } from "zod";
import { CURRENCY_CODES } from "@/lib/constants/profile";
import { formCheckbox, formNumber, id, optionalText, requiredDate, requiredText } from "./common";

const expenseFields = z.object({
    project_id: id("Project"),
    spent_on: requiredDate("Date"),
    description: requiredText("What it was", 200),
    category: optionalText("Category", 60),
    amount: formNumber(
        z.number({ error: "Amount is required" }).positive("Amount must be more than zero").max(100_000_000, "Amount looks too high"),
    ),
    currency: z.enum(CURRENCY_CODES as [string, ...string[]], { error: "Choose a currency" }),
    rebillable: formCheckbox,
    /** The uploaded receipt's key; empty when there is none (or it was removed). */
    receipt_path: z.string().max(300).default(""),
});

export const expenseCreateSchema = expenseFields;
export const expenseUpdateSchema = expenseFields.extend({ id: id("Expense") });
