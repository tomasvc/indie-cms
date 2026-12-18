import { z } from "zod";
import { CURRENCY_CODES } from "@/lib/constants/profile";
import { amount, formNumber, id, isOnOrAfter, optionalText, requiredDate, requiredId } from "./common";

/** Stored statuses. "Overdue" is derived from a sent invoice's due date; see lib/helpers/invoices.ts. */
export const INVOICE_STATUSES = ["draft", "sent", "paid", "void"] as const;
export const INVOICE_CURRENCIES = CURRENCY_CODES;
export const LINE_ITEM_UNITS = ["hrs", "days", "flat", "items", "words", "pages"] as const;
export const DISCOUNT_TYPES = ["percent", "flat"] as const;
export const PAYMENT_METHODS = ["bank_transfer", "stripe", "paypal", "cash", "other"] as const;

const invoiceCode = z
    .string({ error: "Reference number is required" })
    .trim()
    .min(1, { error: "Reference number is required", abort: true })
    .max(10, "Reference number must be 10 characters or fewer")
    .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers and dashes only");

export const lineItemSchema = z.object({
    description: z
        .string()
        .trim()
        .min(1, "Describe this item")
        .max(500, "Description must be 500 characters or fewer"),
    quantity: z.number({ error: "Quantity must be a number" }).positive("Quantity must be more than 0"),
    unit: z.enum(LINE_ITEM_UNITS, { error: "Choose a unit" }),
    unitPrice: amount("Rate"),
});

export const invoiceCreateSchema = z
    .object({
        projectId: requiredId("project"),
        clientId: requiredId("client"),
        code: invoiceCode,
        issueDate: requiredDate("Issue date"),
        dueDate: requiredDate("Due date"),
        currency: z.enum(INVOICE_CURRENCIES, { error: "Choose a currency" }),
        notes: optionalText("Notes", 2000),
        discountValue: amount("Discount"),
        discountType: z.enum(DISCOUNT_TYPES),
        /** One tax line after the discount. A rate of 0 prints no tax row, but keeps any note. */
        taxLabel: optionalText("Tax name", 40),
        taxRate: z.number({ error: "Tax rate must be a number" }).min(0, "Tax rate can't be negative").max(100, "Tax rate can't exceed 100%"),
        taxNote: optionalText("Tax note", 500),
        lineItems: z.array(lineItemSchema).min(1, "Add at least one line item"),
        /** Time entries this new invoice bills; ignored when editing. */
        timeEntryIds: z.array(id("Time entry")).optional(),
        /** Rebillable expenses this new invoice bills; ignored when editing. */
        expenseIds: z.array(id("Expense")).optional(),
        /** The milestone this new invoice bills; ignored when editing. */
        milestoneId: id("Milestone").optional(),
    })
    .refine((v) => isOnOrAfter(v.dueDate, v.issueDate), {
        error: "Due date must be on or after the issue date",
        path: ["dueDate"],
    })
    .refine((v) => v.discountType !== "percent" || v.discountValue <= 100, {
        error: "A percentage discount can't exceed 100%",
        path: ["discountValue"],
    });

export type InvoiceFormValues = z.infer<typeof invoiceCreateSchema>;
export type LineItemValues = z.infer<typeof lineItemSchema>;

export const recordPaymentSchema = z.object({
    invoice_id: id("Invoice"),
    amount: formNumber(z.number({ error: "Enter the amount received" }).positive("Enter the amount received")),
    paid_on: requiredDate("Date received"),
    method: z.enum(PAYMENT_METHODS, { error: "Choose how it was paid" }),
    note: optionalText("Note", 500).optional(),
});

export const paymentIdSchema = z.object({ id: id("Payment") });

export const invoiceIdSchema = z.object({ id: id("Invoice") });

const roundMoney = (value: number) => Math.round(value * 100) / 100;

/** Live preview for the form. Stored totals are computed by `public.invoice_totals` in the database. */
export function calculateInvoiceTotals(
    lineItems: Pick<LineItemValues, "quantity" | "unitPrice">[],
    discountValue: number,
    discountType: (typeof DISCOUNT_TYPES)[number],
    taxRate = 0
) {
    const finite = (n: number) => (Number.isFinite(n) ? n : 0);
    const lineTotals = lineItems.map((item) =>
        roundMoney(roundMoney(finite(item.quantity)) * roundMoney(finite(item.unitPrice)))
    );
    const subtotal = roundMoney(lineTotals.reduce((sum, total) => sum + total, 0));
    const discount = finite(discountValue);
    const discountAmount = roundMoney(
        Math.min(subtotal, discountType === "percent" ? subtotal * (discount / 100) : discount)
    );
    const taxAmount = roundMoney(((subtotal - discountAmount) * finite(taxRate)) / 100);
    return { lineTotals, subtotal, discountAmount, taxAmount, total: roundMoney(subtotal - discountAmount + taxAmount) };
}
