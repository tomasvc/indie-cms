import type { Invoice, Payment } from "@/types";
import { getFinancialSummary } from "@/lib/dashboard/financials";
import { expensesToRebill, timeToInvoice } from "@/lib/helpers/attention";
import { invoiceBalance, invoiceFeeNet, isBilled, isOutstanding, type PassThrough } from "@/lib/helpers/invoices";
import { addDaysISO, currencyOf, isOnOrBetween, sumByCurrency, todayISO, type MoneyByCurrency } from "@/lib/money";

type DashboardProject = {
    id: string;
    value?: number | null;
    status?: string | null;
    currency?: string | null;
    billing_type?: string | null;
    written_off?: number | null;
};
type DashboardInvoice = Pick<Invoice, "id" | "project_id" | "client_id" | "status" | "due_date" | "paid_date" | "issue_date" | "total" | "currency" | "amount_paid" | "tax_amount"> & {
    payments?: Array<Pick<Payment, "amount" | "paid_on">> | null;
};

/** Projects whose fee is still being invoiced: live work, and completed work until it's settled. */
const BILLING = new Set(["active", "review", "completed"]);

export type TopStatsData = {
    monthlyEarnings: MoneyByCurrency;
    previousMonthEarnings: MoneyByCurrency;
    unbilled: MoneyByCurrency;
    forecast30d: MoneyByCurrency;
    forecastCount: number;
    outstanding: MoneyByCurrency;
    invoicesSent: number;
    totalInvoices: number;
};

/**
 * Fee left to invoice on each project still billing, in the project's currency: the fee, less what's
 * been invoiced against it (before tax, and less any expenses rebilled) and any write-off. Completed
 * projects stay in until settled. Hourly projects have no fee to invoice, only time.
 */
export function feeLeftByProject(projects: DashboardProject[], invoices: DashboardInvoice[], passThrough: PassThrough = {}): Map<string, { left: number; currency: string }> {
    const invoicedByProject = invoices.filter(isBilled).reduce<Record<string, MoneyByCurrency>>((acc, invoice) => {
        const currency = currencyOf(invoice);
        const bucket = acc[invoice.project_id] ?? {};
        // Tax and rebilled expenses aren't part of the fee, so they don't count towards it
        bucket[currency] = (bucket[currency] ?? 0) + invoiceFeeNet(invoice, passThrough);
        acc[invoice.project_id] = bucket;
        return acc;
    }, {});

    const left = new Map<string, { left: number; currency: string }>();
    for (const project of projects) {
        if (!BILLING.has(project.status ?? "")) continue;
        // An hourly project's figure is an estimate, not an agreed fee: its money is the time logged
        if (project.billing_type === "hourly") continue;
        const value = typeof project.value === "number" && !Number.isNaN(project.value) ? project.value : 0;
        const currency = currencyOf(project);
        const invoiced = invoicedByProject[project.id]?.[currency] ?? 0;
        const amount = Math.max(0, Math.round((value - invoiced - (Number(project.written_off) || 0)) * 100) / 100);
        if (amount > 0) left.set(project.id, { left: amount, currency });
    }
    return left;
}

/** Work done but not yet invoiced, waiting for its invoice. Needs attention lists the same items one by one. */
export type WaitingToBill = {
    time?: Parameters<typeof timeToInvoice>[0];
    expenses?: Parameters<typeof expensesToRebill>[0];
};

/**
 * Everything left to invoice, per currency: agreed fees not yet invoiced, billable time on hourly
 * projects, and expenses to rebill. These are the same items Needs attention lists, so the two agree.
 */
function getUnbilled(projects: DashboardProject[], invoices: DashboardInvoice[], passThrough: PassThrough, waiting: WaitingToBill): MoneyByCurrency {
    const totals: MoneyByCurrency = {};
    const add = (amount: number, currency: string) => (totals[currency] = Math.round(((totals[currency] ?? 0) + amount) * 100) / 100);
    for (const { left, currency } of feeLeftByProject(projects, invoices, passThrough).values()) add(left, currency);
    for (const [, { amount, currency }] of timeToInvoice(waiting.time ?? [], projects)) add(amount, currency);
    for (const [, { amount, currency }] of expensesToRebill(waiting.expenses ?? [], projects)) add(amount, currency);
    return totals;
}

export function getTopStatsData(
    projects: DashboardProject[],
    invoices: DashboardInvoice[],
    today = todayISO(),
    passThrough: PassThrough = {},
    waiting: WaitingToBill = {}
): TopStatsData {
    const summary = getFinancialSummary(invoices as Invoice[], today);
    const horizon = addDaysISO(today, 30);
    const forecastInvoices = invoices.filter(
        (invoice) => isOutstanding(invoice) && isOnOrBetween(invoice.due_date, today, horizon)
    );

    return {
        monthlyEarnings: summary.monthlyEarnings,
        previousMonthEarnings: summary.previousMonthEarnings,
        unbilled: getUnbilled(projects, invoices, passThrough, waiting),
        forecast30d: sumByCurrency(forecastInvoices, invoiceBalance, currencyOf),
        forecastCount: forecastInvoices.length,
        outstanding: summary.outstanding,
        invoicesSent: summary.unpaidCount,
        totalInvoices: invoices.length,
    };
}
