import type { Expense } from "@/types";
import type { LineItemValues } from "@/lib/schemas/invoice";

type TallyExpense = Pick<Expense, "amount" | "currency" | "rebillable" | "invoice_id">;

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * A project's expenses in its own currency (others are counted apart, never converted).
 * `own` is what the freelancer carries; `toRebill` is rebillable and not on an invoice yet;
 * `rebilled` is on one.
 */
export function expenseTally(expenses: readonly TallyExpense[], currency: string) {
    let total = 0;
    let own = 0;
    let toRebill = 0;
    let rebilled = 0;
    let otherCurrency = 0;
    for (const expense of expenses) {
        if (expense.currency !== currency) {
            otherCurrency += 1;
            continue;
        }
        const amount = Number(expense.amount) || 0;
        total += amount;
        if (!expense.rebillable) own += amount;
        else if (expense.invoice_id) rebilled += amount;
        else toRebill += amount;
    }
    return { total: round(total), own: round(own), toRebill: round(toRebill), rebilled: round(rebilled), otherCurrency };
}

/** What each invoice rebills in expenses, by invoice id: the part of it that isn't fee. */
export function rebilledByInvoice(expenses: ReadonlyArray<Pick<Expense, "invoice_id" | "amount">>): Record<string, number> {
    const byInvoice: Record<string, number> = {};
    for (const expense of expenses) {
        if (!expense.invoice_id) continue;
        byInvoice[expense.invoice_id] = round((byInvoice[expense.invoice_id] ?? 0) + (Number(expense.amount) || 0));
    }
    return byInvoice;
}

/** Rebillable expenses not on an invoice yet, in the invoice's currency. */
export function unbilledExpenses<T extends TallyExpense>(expenses: readonly T[], currency: string): T[] {
    return expenses.filter((expense) => expense.rebillable && !expense.invoice_id && expense.currency === currency);
}

function lineDate(iso: string, locale: string) {
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));
}

/** One invoice line per expense, oldest first: "Stock photos (Dec 10, 2026)", billed at cost. */
export function expensesToLineItems(expenses: ReadonlyArray<Pick<Expense, "description" | "amount" | "spent_on">>, locale = "en"): LineItemValues[] {
    return [...expenses]
        .sort((a, b) => a.spent_on.localeCompare(b.spent_on))
        .map((expense) => ({
            description: `${expense.description} (${lineDate(expense.spent_on, locale)})`,
            quantity: 1,
            unit: "flat" as const,
            unitPrice: Number(expense.amount),
        }));
}

/**
 * What a fixed fee leaves after the costs: time at the project's internal rate and the expenses the
 * freelancer carries. Rebillable expenses pass through to the client, so they aren't costs.
 */
export function feeMargin(fee: number, timeCost: number, ownExpenses: number) {
    const costs = round((Number(timeCost) || 0) + (Number(ownExpenses) || 0));
    return { costs, margin: round((Number(fee) || 0) - costs) };
}
