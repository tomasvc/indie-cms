import type { Client, Invoice } from "@/types";
import { amountReceived, invoiceBalance, invoiceTotal, isBilled, isOutstanding } from "@/lib/helpers/invoices";
import type { MoneyByCurrency } from "@/lib/money";

/** One way to name a client everywhere: the business first, then the contact person. */
export function clientLabel(client: Pick<Client, "name" | "company"> | null | undefined, fallback = "—") {
    if (!client) return fallback;
    const company = client.company?.trim();
    return company && company !== client.name ? `${company} (${client.name})` : client.name;
}

export type ClientTotals = {
    /** Sent and paid invoices. */
    billed: MoneyByCurrency;
    /** Money received, including part payments. */
    paid: MoneyByCurrency;
    /** Still to pay on sent invoices. */
    owed: MoneyByCurrency;
    invoiceCount: number;
};

const emptyTotals = (): ClientTotals => ({ billed: {}, paid: {}, owed: {}, invoiceCount: 0 });

function add(totals: MoneyByCurrency, currency: string, amount: number) {
    totals[currency] = (totals[currency] ?? 0) + amount;
}

/** Per-client money, worked out from invoices so it always matches the invoices list. */
export function getClientTotals(invoices: Array<Pick<Invoice, "client_id" | "status" | "total" | "currency" | "amount_paid">>) {
    const byClient: Record<string, ClientTotals> = {};
    for (const invoice of invoices) {
        if (!isBilled(invoice)) continue;
        const totals = (byClient[invoice.client_id] ??= emptyTotals());
        const currency = invoice.currency || "USD";
        const amount = invoiceTotal(invoice);
        add(totals.billed, currency, amount);
        const received = amountReceived(invoice);
        if (received > 0) add(totals.paid, currency, received);
        if (isOutstanding(invoice)) add(totals.owed, currency, invoiceBalance(invoice));
        totals.invoiceCount += 1;
    }
    return byClient;
}

export function totalsFor(byClient: Record<string, ClientTotals>, clientId: string) {
    return byClient[clientId] ?? emptyTotals();
}

const STATUS_ORDER: Record<Client["status"], number> = { active: 0, lead: 1, archived: 2 };

/** Active clients first, then leads, then archived; alphabetical within each. */
export function sortClients<T extends Pick<Client, "status" | "name" | "company">>(clients: T[]) {
    return [...clients].sort(
        (a, b) => (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3) || clientLabel(a).localeCompare(clientLabel(b))
    );
}
