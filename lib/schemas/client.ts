import { z } from "zod";
import { CURRENCY_CODES } from "@/lib/constants/profile";
import { id, optionalText, optionalUrl, requiredText } from "./common";

export const CLIENT_STATUSES = ["lead", "active", "archived"] as const;
export const TAX_TREATMENTS = ["standard", "reverse_charge", "exempt"] as const;
/** The currency select's "use my default" choice; stored as no currency. */
export const DEFAULT_CURRENCY_CHOICE = "default";

export const clientFormSchema = z.object({
    name: requiredText("Name", 120),
    company: optionalText("Company", 120),
    email: z
        .string()
        .trim()
        .refine((value) => value === "" || z.email().safeParse(value).success, "Enter a valid email address"),
    status: z.enum(CLIENT_STATUSES, { error: "Choose a status" }),
});

/** Editing a client also covers the contact details shown on their page and invoices. */
export const clientUpdateSchema = clientFormSchema.extend({
    id: id("Client"),
    phone: optionalText("Phone", 40),
    website: optionalUrl("Website"),
    address: optionalText("Address", 500),
    country: optionalText("Country", 80),
    vat_number: optionalText("VAT number", 40),
    /** Billing defaults for new invoices and projects with this client. */
    currency: z
        .string()
        .refine((value) => value === DEFAULT_CURRENCY_CHOICE || (CURRENCY_CODES as readonly string[]).includes(value), "Choose a currency"),
    payment_terms_days: z.preprocess(
        (value) => (value === "" || value == null ? null : Number(value)),
        z
            .number({ error: "Payment terms must be a number of days" })
            .int("Use whole days")
            .min(0, "Payment terms can't be negative")
            .max(365, "Payment terms can be at most 365 days")
            .nullable()
    ),
    tax_treatment: z.enum(TAX_TREATMENTS, { error: "Choose how tax applies" }),
});
