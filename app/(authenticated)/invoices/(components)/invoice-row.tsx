import Link from "next/link";
import { FileTextIcon } from "lucide-react";
import { IconTile, money, MetaLine } from "@/components/workroom";
import { cn } from "@/lib/utils";
import type { Invoice } from "@/types";
import { invoiceBalance, isPartPaid, invoiceRef } from "@/lib/helpers/invoices";
import { invoiceState, STATE_TONE_CLASS } from "./invoice-state";

/**
 * An invoice as one linked row, for the client and project pages: code, what it's waiting on,
 * the amount. `context` names what it belongs to when the page doesn't already say.
 */
export function InvoiceRow({ invoice, context, locale, today }: { invoice: Invoice; context?: string; locale: string; today: string }) {
    const state = invoiceState(invoice, locale, today);
    return (
        <Link
            href={`/invoices/${invoice.id}`}
            className="group -mx-2 grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 rounded-row px-2 py-3.5 transition-colors duration-150 hover:bg-muted/60 active:bg-muted/60 active:duration-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
            <IconTile tone={state.tone}><FileTextIcon /></IconTile>
            <span className="min-w-0">
                <MetaLine className="text-title font-bold">
                    <span className="shrink-0 tabular-nums underline-offset-4 group-hover:underline">{invoiceRef(invoice.code)}</span>
                    {context && <span className="truncate font-semibold text-muted-foreground">{context}</span>}
                </MetaLine>
                <span className={cn("block truncate text-meta font-semibold", STATE_TONE_CLASS[state.tone])}>{state.text}</span>
            </span>
            {/* A void invoice was never owed: its amount stays legible but reads as cancelled */}
            <span className={cn("text-right text-title font-bold whitespace-nowrap tabular-nums", invoice.status === "void" && "font-semibold text-muted-foreground line-through decoration-border")}>{money(isPartPaid(invoice) ? invoiceBalance(invoice) : invoice.total, invoice.currency, locale)}</span>
        </Link>
    );
}
