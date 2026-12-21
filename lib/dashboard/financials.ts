import type { Client, Invoice } from "@/types";
import { amountReceived, invoiceBalance, invoiceTotal, isOutstanding, isRevenue, receivedBetween } from "@/lib/helpers/invoices";
import {
    currencyOf,
    daysBetween,
    dominantCurrency,
    exceptCurrency,
    monthRange,
    sumByCurrency,
    todayISO,
    type MoneyByCurrency,
} from "@/lib/money";

export { invoiceTotal };
export type { MoneyByCurrency };

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export type FinancialSummary = {
    monthlyEarnings: MoneyByCurrency;
    previousMonthEarnings: MoneyByCurrency;
    outstanding: MoneyByCurrency;
    unpaidCount: number;
    avgDaysToPay: number | null;
};

/** Owed figures use what's left to pay; revenue uses money received, dated by each payment. */
const owedOf = (invoice: Invoice) => invoiceBalance(invoice);
const receivedOf = (invoice: Invoice) => amountReceived(invoice);
const hasReceived = (invoice: Invoice) => invoice.status !== "void" && amountReceived(invoice) > 0;
const sumPayments = (payments: Array<{ amount: number; invoice: Invoice }>) =>
    sumByCurrency(payments, (payment) => payment.amount, (payment) => currencyOf(payment.invoice));

/**
 * A client as the rest of the app names it: the company first, the contact only without one (as
 * `clientName` in components/workroom). Insights naming "Greg Kowalczyk" beside rows saying "Fieldnote"
 * read as two clients.
 */
const displayName = (client: { name: string; company?: string | null }) => client.company?.trim() || client.name;

export function getFinancialSummary(invoices: Array<Invoice> | null, today = todayISO()): FinancialSummary {
    const list = invoices ?? [];
    const { start, end, previousStart, previousEnd } = monthRange(today);
    const paid = list.filter(isRevenue);

    const previousMonthPayments = receivedBetween(list, previousStart, previousEnd);
    const thisMonthPayments = receivedBetween(list, start, end);
    const outstandingInvoices = list.filter(isOutstanding);
    const paidWithIssueDate = paid.filter((invoice) => invoice.paid_date && invoice.issue_date);

    const totalDays = paidWithIssueDate.reduce(
        (acc, invoice) => acc + daysBetween(invoice.paid_date!, invoice.issue_date!),
        0
    );

    return {
        monthlyEarnings: sumPayments(thisMonthPayments),
        previousMonthEarnings: sumPayments(previousMonthPayments),
        outstanding: sumByCurrency(outstandingInvoices, owedOf, currencyOf),
        unpaidCount: outstandingInvoices.length,
        avgDaysToPay: paidWithIssueDate.length > 0 ? totalDays / paidWithIssueDate.length : null,
    };
}

// -----------------------------------------------------------------------------
// Client breakdown (for Financials card)
// -----------------------------------------------------------------------------

export function getClientFinancialBreakdown(
    clients: Array<Client> | null,
    invoices: Array<Invoice> | null,
    today = todayISO()
): Array<{ id: string; name: string; totals: MoneyByCurrency; count?: number }> {
    const { start, end } = monthRange(today);
    const thisMonthPayments = receivedBetween(invoices ?? [], start, end);
    const thisMonthEarningsByClientId = thisMonthPayments.reduce<Record<string, MoneyByCurrency>>((acc, { invoice, amount }) => {
        const id = invoice.client_id;
        const currency = currencyOf(invoice);
        const bucket = acc[id] ?? {};
        bucket[currency] = (bucket[currency] ?? 0) + amount;
        acc[id] = bucket;
        return acc;
    }, {});

    const totalOf = (totals: MoneyByCurrency) => Object.values(totals).reduce((sum, amount) => sum + amount, 0);

    return (clients ?? [])
        .map((client) => ({ id: client.id, name: displayName(client), totals: thisMonthEarningsByClientId[client.id] ?? {} }))
        .filter((client) => totalOf(client.totals) > 0)
        .sort((a, b) => totalOf(b.totals) - totalOf(a.totals));
}

// -----------------------------------------------------------------------------
// Repeat business rate: % of revenue from active clients with multiple invoices
// -----------------------------------------------------------------------------

export type RepeatBusinessChartItem = {
    name: string;
    value: number;
    isOverall?: boolean;
};

export function getRepeatBusinessData(
    clients: Array<Client> | null,
    invoices: Array<Invoice> | null
): { overallPercent: number; chartData: RepeatBusinessChartItem[]; currency: string | null; otherCurrencies: MoneyByCurrency } {
    const paid = (invoices ?? []).filter(hasReceived);
    const paidTotals = sumByCurrency(paid, receivedOf, currencyOf);
    const currency = dominantCurrency(paidTotals);
    const otherCurrencies = exceptCurrency(paidTotals, currency);
    const invList = currency ? paid.filter((invoice) => currencyOf(invoice) === currency) : [];
    const clientList = clients ?? [];
    const pack = (overallPercent: number, chartData: RepeatBusinessChartItem[]) => ({
        overallPercent,
        chartData,
        currency,
        otherCurrencies,
    });

    const totalRevenue = invList.reduce((acc, inv) => acc + receivedOf(inv), 0);
    if (totalRevenue <= 0) {
        return pack(0, [{ name: "Overall", value: 0, isOverall: true }]);
    }

    const activeClientIds = new Set(
        clientList
            .filter((c) => String((c as Client & { status?: string }).status ?? "").toLowerCase() === "active")
            .map((c) => c.id)
    );

    const revenueByClientId: Record<string, number> = {};
    const invoiceCountByClientId: Record<string, number> = {};
    for (const inv of invList) {
        const cid = inv.client_id;
        if (!cid) continue;
        revenueByClientId[cid] = (revenueByClientId[cid] ?? 0) + receivedOf(inv);
        invoiceCountByClientId[cid] = (invoiceCountByClientId[cid] ?? 0) + 1;
    }

    const repeatClientIds = [...activeClientIds].filter((id) => (invoiceCountByClientId[id] ?? 0) >= 2);
    const repeatRevenue = repeatClientIds.reduce((acc, id) => acc + (revenueByClientId[id] ?? 0), 0);
    const overallPercent = Math.round((repeatRevenue / totalRevenue) * 100);

    const clientIdToName: Record<string, string> = {};
    for (const c of clientList) {
        clientIdToName[c.id] = displayName(c);
    }

    const chartData: RepeatBusinessChartItem[] = [{ name: "Overall", value: overallPercent, isOverall: true }];

    // If no clients are "active", treat all clients as active so we still show repeat % by invoice count
    let clientIdsForRepeat = repeatClientIds;
    if (repeatClientIds.length === 0 && totalRevenue > 0) {
        const anyClientWithMultipleInvoices = Object.entries(invoiceCountByClientId).filter(([, count]) => count >= 2);
        if (anyClientWithMultipleInvoices.length > 0) {
            const repeatRevenueFallback = anyClientWithMultipleInvoices.reduce(
                (acc, [id]) => acc + (revenueByClientId[id] ?? 0),
                0
            );
            const overallFallback = Math.round((repeatRevenueFallback / totalRevenue) * 100);
            chartData[0] = { name: "Overall", value: overallFallback, isOverall: true };
            clientIdsForRepeat = anyClientWithMultipleInvoices.map(([id]) => id);
            const repeatRevenue = repeatRevenueFallback;
            const repeatClientsWithRevenue = clientIdsForRepeat
                .map((id) => ({
                    id,
                    name: clientIdToName[id] ?? "Unknown",
                    revenue: revenueByClientId[id] ?? 0,
                }))
                .filter((c) => c.revenue > 0)
                .sort((a, b) => b.revenue - a.revenue);
            const topRepeat = repeatClientsWithRevenue.slice(0, 4);
            const others = repeatClientsWithRevenue.slice(4);
            const othersRevenue = others.reduce((acc, c) => acc + c.revenue, 0);
            chartData.push(
                ...topRepeat.map((c) => ({
                    name: displayName(c),
                    value: Math.round((c.revenue / repeatRevenue) * 100),
                    isOverall: false as const,
                }))
            );
            if (others.length > 0) {
                chartData.push({
                    name: "Others",
                    value: Math.round((othersRevenue / repeatRevenue) * 100),
                    isOverall: false,
                });
            }
            return pack(overallFallback, chartData);
        }
    }

    if (repeatRevenue <= 0) {
        return pack(overallPercent, chartData);
    }

    const repeatClientsWithRevenue = clientIdsForRepeat
        .map((id) => ({
            id,
            name: clientIdToName[id] ?? "Unknown",
            revenue: revenueByClientId[id] ?? 0,
        }))
        .filter((c) => c.revenue > 0)
        .sort((a, b) => b.revenue - a.revenue);

    const topRepeat = repeatClientsWithRevenue.slice(0, 4);
    const others = repeatClientsWithRevenue.slice(4);
    const othersRevenue = others.reduce((acc, c) => acc + c.revenue, 0);

    chartData.push(
        ...topRepeat.map((c) => ({
            name: displayName(c),
            value: Math.round((c.revenue / repeatRevenue) * 100),
            isOverall: false as const,
        }))
    );
    if (others.length > 0) {
        chartData.push({
            name: "Others",
            value: Math.round((othersRevenue / repeatRevenue) * 100),
            isOverall: false,
        });
    }

    return pack(overallPercent, chartData);
}

// -----------------------------------------------------------------------------
// Clients breakdown by revenue (all-time) for half-pie chart + overdependence warnings
// -----------------------------------------------------------------------------

export type ClientRevenueSegment = {
    name: string;
    value: number;
    percent: number;
};

/**
 * A share is only ever of one currency. `inCurrency` is set when other currencies exist beside it, so
 * the sentence can say which ("68% of what you're owed in USD") instead of implying all of it.
 */
export type RevenueWarning =
    | { type: "overdependence"; clientName: string; percent: number; inCurrency?: string }
    | { type: "single_client"; clientName: string }
    | { type: "top2_concentration"; client1: string; client2: string; percent: number; inCurrency?: string }
    | { type: "dormant_top_client"; clientName: string; status: "lead" | "archived" }
    | { type: "overdue_concentration"; clientName: string; percent: number; amount: number; inCurrency?: string };

export function getClientRevenueBreakdown(
    clients: Array<Client> | null,
    invoices: Array<Invoice> | null
): {
    pieData: ClientRevenueSegment[];
    totalClients: number;
    totalRevenue: number;
    currency: string | null;
    otherCurrencies: MoneyByCurrency;
    warnings: RevenueWarning[];
} {
    const all = invoices ?? [];
    const paid = all.filter(hasReceived);
    const paidTotals = sumByCurrency(paid, receivedOf, currencyOf);
    const currency = dominantCurrency(paidTotals);
    const otherCurrencies = exceptCurrency(paidTotals, currency);
    // Revenue shares are of this currency only: name it when other currencies were paid too
    const revenueIn = currency && Object.keys(otherCurrencies).length > 0 ? currency : undefined;
    const invList = currency ? paid.filter((invoice) => currencyOf(invoice) === currency) : [];
    const clientList = clients ?? [];

    const totalRevenue = invList.reduce((acc, inv) => acc + receivedOf(inv), 0);
    const revenueByClientId: Record<string, number> = {};
    for (const inv of invList) {
        const cid = inv.client_id;
        if (!cid) continue;
        revenueByClientId[cid] = (revenueByClientId[cid] ?? 0) + receivedOf(inv);
    }

    const clientIdToName: Record<string, string> = {};
    for (const c of clientList) {
        clientIdToName[c.id] = displayName(c);
    }

    const clientsWithRevenue = (clientList ?? [])
        .map((c) => ({
            id: c.id,
            name: displayName(c),
            revenue: revenueByClientId[c.id] ?? 0,
        }))
        .filter((c) => c.revenue > 0)
        .sort((a, b) => b.revenue - a.revenue);

    const warnings: RevenueWarning[] = [];
    const pieData: ClientRevenueSegment[] = [];

    if (totalRevenue > 0) {
    const shares = wholeShares(clientsWithRevenue.map((c) => c.revenue));
    clientsWithRevenue.forEach((c, index) => pieData.push({ name: displayName(c), value: c.revenue, percent: shares[index] }));
    for (const c of clientsWithRevenue) {
        const percent = (c.revenue / totalRevenue) * 100;
        // With one paying client, "makes up 100%" only repeats "is your only paying client"
        if (percent > 50 && clientsWithRevenue.length > 1) {
            warnings.push({ type: "overdependence", clientName: c.name, percent: Math.round(percent), inCurrency: revenueIn });
        }
    }

    // Single client: only one revenue source
    if (clientsWithRevenue.length === 1) {
        warnings.push({ type: "single_client", clientName: clientsWithRevenue[0].name });
    }

    // Top-2 concentration: together >75% but neither alone triggers overdependence
    if (clientsWithRevenue.length >= 2) {
        const top1Pct = (clientsWithRevenue[0].revenue / totalRevenue) * 100;
        const top2Pct = ((clientsWithRevenue[0].revenue + clientsWithRevenue[1].revenue) / totalRevenue) * 100;
        if (top1Pct <= 50 && top2Pct > 75) {
            warnings.push({
                type: "top2_concentration",
                client1: clientsWithRevenue[0].name,
                client2: clientsWithRevenue[1].name,
                percent: Math.round(top2Pct),
                inCurrency: revenueIn,
            });
        }
    }

    // Dormant top client: highest earner is not an active client
    if (clientsWithRevenue.length > 0) {
        const topClient = clientList.find((c) => c.id === clientsWithRevenue[0].id);
        if (topClient && topClient.status !== "active") {
            warnings.push({
                type: "dormant_top_client",
                clientName: displayName(topClient),
                status: topClient.status as "lead" | "archived",
            });
        }
    }
    }

    // Outstanding concentration, in the same currency as the revenue chart.
    const outstandingCurrency = currency ?? dominantCurrency(sumByCurrency(all.filter(isOutstanding), owedOf, currencyOf));
    // Owed in more than one currency: the share is of this one, and says so
    const owedIn = outstandingCurrency && all.some((invoice) => isOutstanding(invoice) && currencyOf(invoice) !== outstandingCurrency) ? outstandingCurrency : undefined;
    const unpaidInvoices = outstandingCurrency
        ? all.filter((invoice) => isOutstanding(invoice) && currencyOf(invoice) === outstandingCurrency)
        : [];
    const totalOutstanding = unpaidInvoices.reduce((acc, inv) => acc + owedOf(inv), 0);
    if (totalOutstanding > 0) {
        const outstandingByClient: Record<string, number> = {};
        for (const inv of unpaidInvoices) {
            if (!inv.client_id) continue;
            outstandingByClient[inv.client_id] = (outstandingByClient[inv.client_id] ?? 0) + owedOf(inv);
        }
        const [topClientId, topAmount] = Object.entries(outstandingByClient).sort((a, b) => b[1] - a[1])[0] ?? [];
        // The only paying client holding all that's owed says nothing "is your only paying client" doesn't
        const onlyClient = clientsWithRevenue.length === 1 && clientsWithRevenue[0].id === topClientId;
        if (topClientId && !onlyClient) {
            const pct = (topAmount / totalOutstanding) * 100;
            if (pct > 60) {
                warnings.push({
                    type: "overdue_concentration",
                    clientName: clientIdToName[topClientId] ?? "Unknown",
                    percent: Math.round(pct),
                    amount: topAmount,
                    inCurrency: owedIn,
                });
            }
        }
    }

    return {
        pieData,
        totalClients: clientList.length,
        totalRevenue,
        currency,
        otherCurrencies,
        warnings,
    };
}

/**
 * Whole percentages of the total that always add up to 100 (largest remainder): rounding each share
 * on its own gives legends like 67 + 26 + 3 + 2 + 1 = 99.
 */
export function wholeShares(values: number[]): number[] {
    const total = values.reduce((sum, value) => sum + value, 0);
    if (total <= 0) return values.map(() => 0);
    const exact = values.map((value) => (value / total) * 100);
    const shares = exact.map(Math.floor);
    const order = exact.map((value, index) => ({ index, rest: value - Math.floor(value) })).sort((a, b) => b.rest - a.rest);
    const missing = 100 - shares.reduce((sum, share) => sum + share, 0);
    for (let i = 0; i < missing; i++) shares[order[i].index] += 1;
    return shares;
}
