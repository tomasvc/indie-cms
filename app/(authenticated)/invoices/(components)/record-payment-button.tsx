"use client";

import { useState } from "react";
import { BanknoteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Invoice } from "@/types";
import { MarkPaidDialog } from "./invoice-dialogs";

/** Opens the record-payment dialog for one invoice, for use outside the invoices table. */
export function RecordPaymentButton({ invoice, onPaid, className, icon = true }: {
    invoice: Invoice;
    onPaid?: () => void;
    className?: string;
    /** The dashboard's row actions are text-only; elsewhere the button keeps its icon. */
    icon?: boolean;
}) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button type="button" variant="outline" size="sm" className={className} onClick={() => setOpen(true)}>
                {icon && <BanknoteIcon aria-hidden />}
                Record payment
            </Button>
            {open && <MarkPaidDialog invoice={invoice} onOpenChange={setOpen} onPaid={onPaid} />}
        </>
    );
}
