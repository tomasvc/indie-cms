"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { money, shortDate } from "@/components/workroom";
import { useFormAction } from "@/hooks/use-form-action";
import { deleteInvoice, markInvoiceDraft, recordPayment, removePayment, voidInvoice } from "@/lib/actions/invoices";
import type { ActionState } from "@/lib/forms/action-state";
import { amountReceived, invoiceBalance, invoiceRef } from "@/lib/helpers/invoices";
import { roundMoney, todayISO } from "@/lib/money";
import { PAYMENT_METHODS } from "@/lib/schemas/invoice";
import type { Invoice, Payment } from "@/types";

export const PAYMENT_METHOD_LABELS: Record<(typeof PAYMENT_METHODS)[number], string> = {
    bank_transfer: "Bank transfer",
    stripe: "Stripe",
    paypal: "PayPal",
    cash: "Cash",
    other: "Other",
};

type DialogProps = {
    invoice: Invoice;
    /** False while it animates closed (see DialogExit). */
    open?: boolean;
    onOpenChange: (open: boolean) => void;
};

/**
 * Money received, in full or in part. The amount starts at what's left to pay; a smaller amount
 * leaves the invoice part paid and says how much is still owed.
 */
export function RecordPaymentDialog({ invoice, open = true, onOpenChange, onPaid, locale = "en" }: DialogProps & {
    /** Called when this payment settles the invoice. */
    onPaid?: () => void;
    locale?: string;
}) {
    const currency = invoice.currency || "USD";
    const balance = invoiceBalance(invoice);
    const received = amountReceived(invoice);
    const [amount, setAmount] = useState(String(balance));
    const typed = Number(amount);
    const left = amount !== "" && Number.isFinite(typed) && typed > 0 ? roundMoney(balance - typed) : null;
    // Over the balance: the live line below says so, and the form isn't sent
    const over = left !== null && left < 0;

    const { state, isPending, onSubmit, errors } = useFormAction(recordPayment, {
        onSuccess: (_formData, result) => {
            onOpenChange(false);
            if (result.settled) {
                onPaid?.();
                if (!onPaid) toast(`${invoiceRef(invoice.code)} is paid in full`);
            } else {
                toast("Payment recorded", { description: `${money(Math.max(0, left ?? 0), currency, locale)} left to pay on ${invoiceRef(invoice.code)}.` });
            }
        },
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <form
                    onSubmit={(event) => {
                        if (over) {
                            event.preventDefault();
                            (event.currentTarget.elements.namedItem("amount") as HTMLInputElement | null)?.focus();
                            return;
                        }
                        onSubmit(event);
                    }}
                    noValidate
                >
                    <input type="hidden" name="invoice_id" value={invoice.id} />
                    <DialogHeader>
                        <DialogTitle>Record payment</DialogTitle>
                        <DialogDescription>
                            {received > 0
                                ? `${invoiceRef(invoice.code)}: ${money(received, currency, locale)} received of ${money(Number(invoice.total), currency, locale)}.`
                                : `${invoiceRef(invoice.code)}, for ${money(Number(invoice.total), currency, locale)}.`}
                        </DialogDescription>
                    </DialogHeader>
                    <FieldGroup className="my-4">
                        <Field data-invalid={over || !!errors("amount")}>
                            <FieldLabel htmlFor="payment-amount">Amount received ({currency})</FieldLabel>
                            <Input
                                id="payment-amount"
                                name="amount"
                                type="number"
                                inputMode="decimal"
                                min={0.01}
                                max={balance}
                                step={0.01}
                                value={amount}
                                onChange={(event) => setAmount(event.target.value)}
                                aria-invalid={over || !!errors("amount")}
                                aria-describedby="payment-amount-left"
                                autoFocus
                            />
                            <FieldDescription id="payment-amount-left" aria-live="polite" className={over ? "text-destructive" : undefined}>
                                {left === null
                                    ? `${money(balance, currency, locale)} left to pay.`
                                    : left === 0
                                      ? "Pays the invoice in full."
                                      : left > 0
                                        ? `Part payment. Leaves ${money(left, currency, locale)} to pay.`
                                        : `That's more than the ${money(balance, currency, locale)} left to pay.`}
                            </FieldDescription>
                            {!over && <FieldError errors={errors("amount")} />}
                        </Field>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field data-invalid={!!errors("paid_on")}>
                                <FieldLabel htmlFor="payment-date">Date received</FieldLabel>
                                <Input
                                    id="payment-date"
                                    name="paid_on"
                                    type="date"
                                    defaultValue={todayISO()}
                                    aria-invalid={!!errors("paid_on")}
                                />
                                <FieldError errors={errors("paid_on")} />
                            </Field>
                            <Field data-invalid={!!errors("method")}>
                                <FieldLabel htmlFor="payment-method">How it was paid</FieldLabel>
                                <Select name="method" defaultValue="bank_transfer">
                                    <SelectTrigger id="payment-method" aria-invalid={!!errors("method")}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {PAYMENT_METHODS.map((method) => (
                                            <SelectItem key={method} value={method}>
                                                {PAYMENT_METHOD_LABELS[method]}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError errors={errors("method")} />
                            </Field>
                        </div>
                        <Field data-invalid={!!errors("note")}>
                            <FieldLabel htmlFor="payment-note">
                                Note <span className="font-medium text-muted-foreground">Optional</span>
                            </FieldLabel>
                            <Input id="payment-note" name="note" maxLength={500} placeholder="Deposit, or the bank reference" aria-invalid={!!errors("note")} />
                            <FieldError errors={errors("note")} />
                        </Field>
                        {state.error && !state.fieldErrors && <FieldError>{state.error}</FieldError>}
                    </FieldGroup>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isPending} pending={isPending}>
                            {isPending ? "Saving…" : "Record payment"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Takes one payment off its invoice. Says what the invoice will owe afterwards. */
export function RemovePaymentDialog({ invoice, payment, open = true, onOpenChange, locale = "en" }: DialogProps & { payment: Payment; locale?: string }) {
    const currency = invoice.currency || "USD";
    const { state, isPending, onSubmit } = useFormAction(removePayment, { onSuccess: () => onOpenChange(false) });
    const owedAfter = roundMoney(invoiceBalance(invoice) + Number(payment.amount));
    const method = payment.method ? ` by ${PAYMENT_METHOD_LABELS[payment.method].toLowerCase()}` : "";

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Remove this payment?</AlertDialogTitle>
                    <AlertDialogDescription>
                        {money(Number(payment.amount), currency, locale)} received {shortDate(payment.paid_on, locale, todayISO())}{method} comes off {invoiceRef(invoice.code)}.
                        {" "}It will owe {money(owedAfter, currency, locale)} again.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                {state.error && <p className="text-body text-destructive">{state.error}</p>}
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>Keep it</AlertDialogCancel>
                    <form onSubmit={onSubmit}>
                        <input type="hidden" name="id" value={payment.id} />
                        <Button type="submit" variant="destructive" disabled={isPending} pending={isPending}>
                            {isPending ? "Removing…" : "Remove payment"}
                        </Button>
                    </form>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

function ConfirmInvoiceDialog({
    invoice,
    open = true,
    onOpenChange,
    action,
    title,
    description,
    confirmLabel,
    pendingLabel,
    destructive,
}: DialogProps & {
    action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
    title: string;
    description: string;
    confirmLabel: string;
    pendingLabel: string;
    destructive?: boolean;
}) {
    const { state, isPending, onSubmit } = useFormAction(action, { onSuccess: () => onOpenChange(false) });

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                {state.error && <p className="text-body text-destructive">{state.error}</p>}
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
                    <form onSubmit={onSubmit}>
                        <input type="hidden" name="id" value={invoice.id} />
                        <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={isPending} pending={isPending}>
                            {isPending ? pendingLabel : confirmLabel}
                        </Button>
                    </form>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export function MarkDraftDialog(props: DialogProps) {
    return (
        <ConfirmInvoiceDialog
            {...props}
            action={markInvoiceDraft}
            title={`Move ${invoiceRef(props.invoice.code)} back to draft?`}
            description="Use this to change an invoice you sent by mistake. Your client keeps any copy they already have."
            confirmLabel="Move to draft"
            pendingLabel="Saving…"
        />
    );
}

export function VoidInvoiceDialog(props: DialogProps) {
    return (
        <ConfirmInvoiceDialog
            {...props}
            action={voidInvoice}
            title={`Void ${invoiceRef(props.invoice.code)}?`}
            description="It stays on record as void and no longer counts as owed. Its share link stops working."
            confirmLabel="Void invoice"
            pendingLabel="Voiding…"
            destructive
        />
    );
}

export function DeleteInvoiceDialog(props: DialogProps) {
    return (
        <ConfirmInvoiceDialog
            {...props}
            action={deleteInvoice}
            title={`Delete ${invoiceRef(props.invoice.code)}?`}
            description="The invoice and its lines are removed for good."
            confirmLabel="Delete"
            pendingLabel="Deleting…"
            destructive
        />
    );
}
