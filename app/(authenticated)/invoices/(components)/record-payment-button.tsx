"use client";

import { DialogExit } from "@/components/dialog-exit";
import { useState } from "react";
import { BanknoteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Invoice } from "@/types";
import { RecordPaymentDialog } from "./invoice-dialogs";

/** Opens the record-payment dialog for one invoice. `onPaid` runs when a payment settles it. */
export function RecordPaymentButton({ invoice, onPaid, locale, className, icon = true, variant = "outline" }: {
    invoice: Invoice;
    onPaid?: () => void;
    locale?: string;
    className?: string;
    /** The dashboard's row actions are text-only; elsewhere the button keeps its icon. */
    icon?: boolean;
    /** Primary where recording the payment is the page's main action. */
    variant?: "outline" | "default" | "ghost";
}) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button type="button" variant={variant} size="sm" className={className} onClick={() => setOpen(true)}>
                {icon && <BanknoteIcon aria-hidden />}
                Record payment
            </Button>
            <DialogExit value={open}>
                {(_, isOpen) => <RecordPaymentDialog invoice={invoice} open={isOpen} onOpenChange={setOpen} onPaid={onPaid} locale={locale} />}
            </DialogExit>
        </>
    );
}
