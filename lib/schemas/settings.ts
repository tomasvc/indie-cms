import { z } from "zod";
import { CURRENCY_CODES, LANGUAGE_VALUES, TIMEZONE_VALUES } from "@/lib/constants/profile";
import { amount, optionalText, optionalUrl, requiredText } from "./common";

const optionalChoice = (values: readonly string[], message: string) =>
    z.string().refine((value) => value === "" || values.includes(value), message);

export const timezoneSchema = optionalChoice(TIMEZONE_VALUES, "Choose a timezone from the list");

export const profileSchema = z.object({
    full_name: requiredText("Full name", 100),
    company_name: optionalText("Company name", 120),
    address: optionalText("Address", 300),
    avatar_url: optionalUrl("Avatar URL"),
    hourly_rate: amount("Hourly rate").max(100_000, "Hourly rate looks too high"),
    currency: z.enum(CURRENCY_CODES, { error: "Choose a currency" }),
    tax_id: optionalText("Tax ID", 40),
    timezone: timezoneSchema,
    language: optionalChoice(LANGUAGE_VALUES, "Choose a language from the list"),
    /** Getting paid: printed on invoices and used as their defaults. */
    payment_details: optionalText("How to pay", 1000),
    payment_terms_days: z
        .number({ error: "Payment terms must be a number of days" })
        .int("Use whole days")
        .min(0, "Payment terms can't be negative")
        .max(365, "Payment terms can be at most 365 days")
        .nullable(),
    tax_label: optionalText("Tax name", 40),
    tax_rate: z.number({ error: "Tax rate must be a number" }).min(0, "Tax rate can't be negative").max(100, "Tax rate can't exceed 100%"),
    reverse_charge_note: optionalText("Reverse-charge statement", 500),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;

/** First-run details: what every invoice needs in its From block, plus the rate new projects start with. */
export const onboardingSchema = z.object({
    full_name: requiredText("Your name", 100),
    company_name: optionalText("Business name", 120),
    currency: z.enum(CURRENCY_CODES, { error: "Choose a currency" }),
    hourly_rate: amount("Hourly rate").max(100_000, "Hourly rate looks too high"),
});

export type OnboardingValues = z.infer<typeof onboardingSchema>;
