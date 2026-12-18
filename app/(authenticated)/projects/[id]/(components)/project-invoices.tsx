import Link from "next/link";
import { FileUpIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { headerActionClass, money, moneyTotals, panelClass, SectionTitle, shortDate, MetaLine } from "@/components/workroom";
import { invoiceBalance, invoiceTotal, isBilled, isOutstanding } from "@/lib/helpers/invoices";
import { currencyOf, sumByCurrency, todayISO } from "@/lib/money";
import type { Expense, Invoice } from "@/types";
import { rebilledByInvoice } from "@/lib/helpers/expenses";
import { InvoiceRow } from "../../../invoices/(components)/invoice-row";
import { EmptyState } from "@/components/empty-state";
import { nextInvoiceLabel, NextInvoiceText, type NextInvoice } from "./next-invoice";

/** What has been billed on this project, and what's still owed. */
export function ProjectInvoices({ projectId, invoices, expenses, currency, locale, next }: {
    projectId: string;
    invoices: Invoice[];
    /** For the expenses rebilled on these invoices, which the Money column leaves out of "Invoiced". */
    expenses: Expense[];
    currency: string;
    locale: string;
    /** The invoice the work is waiting on, the same one the Overview points at. */
    next: NextInvoice | null;
}) {
    const billed = sumByCurrency(invoices.filter(isBilled), invoiceTotal, (invoice) => currencyOf(invoice, currency));
    const owed = sumByCurrency(invoices.filter(isOutstanding), invoiceBalance, (invoice) => currencyOf(invoice, currency));
    const today = todayISO();
    const taxed = invoices.some((invoice) => isBilled(invoice) && Number(invoice.tax_amount) > 0);
    const m = (amount: number) => money(amount, currency, locale);
    // Rebilled expenses on billed invoices in the project's currency: here they're in the total, so say so
    const passThrough = rebilledByInvoice(expenses);
    const rebilled = invoices.filter((invoice) => isBilled(invoice) && currencyOf(invoice, currency) === currency)
        .reduce((sum, invoice) => sum + (passThrough[invoice.id] ?? 0), 0);
    const date = (iso: string) => shortDate(iso, locale, today);
    const total = (value: typeof owed) => moneyTotals(value, locale, currency) || moneyTotals({ [currency]: 0 }, locale, currency);

    return (
        <section aria-labelledby="project-invoices" className={panelClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <SectionTitle id="project-invoices">Invoices</SectionTitle>
                    {invoices.length > 0 && (
                        <MetaLine className="mt-0.5 flex-wrap text-body font-medium text-muted-foreground tabular-nums">
                            {/* "Invoiced", as in the Money column there, which counts before tax; here it's what the client was sent */}
                            <span>Invoiced {total(billed)}{taxed || rebilled > 0 ? ` incl. ${[taxed && "tax", rebilled > 0 && `${m(rebilled)} of expenses`].filter(Boolean).join(" and ")}` : ""}</span>
                            <span>Owed <span className={Object.values(owed).some((v) => v > 0) ? "font-bold text-foreground" : ""}>{total(owed)}</span></span>
                        </MetaLine>
                    )}
                </div>
                <div className="flex w-full gap-2 *:flex-1 @md:w-auto @md:*:flex-none">
                    {/* With an invoice already waiting, that one leads and a blank one steps back */}
                    <Button asChild variant={next ? "outline" : "default"} className={headerActionClass}>
                        <Link href={`/invoices/new?project=${projectId}`}><PlusIcon aria-hidden />New invoice</Link>
                    </Button>
                </div>
            </div>
            {next && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-row bg-wr-soft py-2.5 pr-2.5 pl-3.5">
                    <p className="min-w-0 flex-1 basis-56 text-body font-medium"><NextInvoiceText next={next} m={m} date={date} /></p>
                    <Button asChild className="h-11 rounded-control @4xl/page:h-10">
                        <Link href={next.href}><FileUpIcon aria-hidden />{nextInvoiceLabel(next, m)}</Link>
                    </Button>
                </div>
            )}
            {invoices.length === 0 ? (
                <EmptyState size="compact" art="invoices" title="Nothing billed yet">Invoice the fee, or the time you&apos;ve logged, with New invoice.</EmptyState>
            ) : (
                <ul className="mt-2">
                    {invoices.map((invoice) => (
                        <li key={invoice.id} className="border-t first:border-t-0">
                            <InvoiceRow invoice={invoice} locale={locale} today={today} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
