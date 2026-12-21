"use client";

import { DialogExit } from "@/components/dialog-exit";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MetaLine, money, shortDate } from "@/components/workroom";
import { amountReceived, invoiceBalance } from "@/lib/helpers/invoices";
import { todayISO } from "@/lib/money";
import type { Invoice, Payment } from "@/types";
import { PAYMENT_METHOD_LABELS, RemovePaymentDialog } from "./invoice-dialogs";

/**
 * The money received against one invoice, newest last, with what's left. For the owner only: it
 * never prints, and the client sees the totals on the document instead. A payment recorded by
 * mistake is removed here, which is also how a paid invoice goes back to owing.
 */
export function InvoicePayments({ invoice, locale }: { invoice: Invoice; locale: string }) {
    const [removing, setRemoving] = useState<Payment | null>(null);
    const payments = invoice.payments ?? [];
    if (payments.length === 0) return null;

    const today = todayISO();
    const currency = invoice.currency || "USD";
    const balance = invoiceBalance(invoice);

    return (
        <section aria-labelledby={`payments-${invoice.id}`} className="rounded-panel bg-card px-[18px] pt-4 pb-2 print:hidden @2xl/page:px-[26px]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id={`payments-${invoice.id}`} className="text-title font-bold">Payments</h2>
                <p className="text-meta font-semibold text-muted-foreground tabular-nums">
                    {money(amountReceived(invoice), currency, locale)} received
                    {invoice.status === "paid" ? ", paid in full" : `, ${money(balance, currency, locale)} left to pay`}
                </p>
            </div>
            <ul className="mt-1 divide-y">
                {payments.map((payment) => {
                    const amount = money(Number(payment.amount), currency, locale);
                    const date = shortDate(payment.paid_on, locale, today);
                    return (
                        <li key={payment.id} className="flex min-h-12 items-center gap-x-4 py-1.5">
                            <span className="w-24 shrink-0 text-body font-bold tabular-nums">{amount}</span>
                            <MetaLine className="min-w-0 flex-1 text-meta font-medium text-muted-foreground">
                                <span className="shrink-0">{date}</span>
                                {payment.method && <span className="shrink-0">{PAYMENT_METHOD_LABELS[payment.method]}</span>}
                                {payment.note && <span className="truncate">{payment.note}</span>}
                            </MetaLine>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="shrink-0 text-muted-foreground hover:text-destructive pointer-coarse:h-11"
                                onClick={() => setRemoving(payment)}
                                aria-label={`Remove the ${amount} payment from ${date}`}
                            >
                                Remove
                            </Button>
                        </li>
                    );
                })}
            </ul>
            <DialogExit value={removing}>
                {(payment, open) => <RemovePaymentDialog invoice={invoice} payment={payment} locale={locale} open={open} onOpenChange={(next) => !next && setRemoving(null)} />}
            </DialogExit>
        </section>
    );
}
