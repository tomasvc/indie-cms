"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FileTextIcon, PaperclipIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { money, shortDate } from "@/components/workroom";
import { useFormAction } from "@/hooks/use-form-action";
import { createExpense, updateExpense } from "@/lib/actions/expenses";
import { CURRENCY_OPTIONS } from "@/lib/constants/profile";
import { todayISO } from "@/lib/money";
import { discardReceipt, openReceipt, RECEIPT_MAX_BYTES, RECEIPT_TYPES, uploadReceipt } from "@/lib/receipts";
import type { Expense } from "@/types";
import { invoiceRef } from "@/lib/helpers/invoices";

/** Common kinds, offered as suggestions; any other word works too. */
const CATEGORY_SUGGESTIONS = ["Software", "Stock assets", "Fonts", "Printing", "Hosting", "Travel", "Subcontractor", "Hardware"];

/**
 * Add or edit an expense. A receipt uploads as soon as it's picked, into the user's private folder;
 * one that's picked and then abandoned (Cancel, Escape, or replaced before saving) is removed again.
 * An expense on an invoice keeps its amount, date, currency and rebilling as billed.
 */
export function ExpenseForm({ projectId, currency, expense, invoiceCode, locale, onDone }: {
    projectId: string;
    /** The project's currency, the default for a new expense. */
    currency: string;
    expense?: Expense;
    invoiceCode?: string;
    locale: string;
    onDone: () => void;
}) {
    const isEdit = !!expense;
    const locked = !!expense?.invoice_id;
    const idPrefix = isEdit ? "edit-expense" : "new-expense";
    const [receipt, setReceipt] = useState(expense?.receipt_path ?? "");
    const [receiptName, setReceiptName] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    // Receipts uploaded in this dialog that aren't saved yet
    const fresh = useRef(new Set<string>());
    const fileRef = useRef<HTMLInputElement>(null);
    const [expenseCurrency, setExpenseCurrency] = useState(expense?.currency ?? currency);

    const { state, isPending, onSubmit, errors } = useFormAction(isEdit ? updateExpense : createExpense, {
        onSuccess: () => {
            // The saved receipt stays; anything else picked along the way goes
            for (const path of fresh.current) if (path !== receipt) void discardReceipt(path);
            fresh.current.clear();
            onDone();
        },
    });

    // However the dialog closes without saving, its uploads go with it
    useEffect(() => {
        const uploads = fresh.current;
        return () => {
            for (const path of uploads) void discardReceipt(path);
            uploads.clear();
        };
    }, []);

    async function pick(file: File) {
        setUploadError(null);
        if (!RECEIPT_TYPES.includes(file.type)) return setUploadError("Use a PDF, or a PNG, JPG, WebP or HEIC image.");
        if (file.size > RECEIPT_MAX_BYTES) return setUploadError("Keep the receipt under 10 MB.");
        setUploading(true);
        try {
            const path = await uploadReceipt(file);
            fresh.current.add(path);
            setReceipt(path);
            setReceiptName(file.name);
        } catch {
            setUploadError("Couldn't upload the receipt. Please try again.");
        } finally {
            setUploading(false);
            if (fileRef.current) fileRef.current.value = "";
        }
    }

    const spentOn = expense?.spent_on?.slice(0, 10) ?? todayISO();
    const otherCurrency = expenseCurrency !== currency;

    return (
        <form onSubmit={onSubmit} noValidate>
            <input type="hidden" name="project_id" value={projectId} />
            {expense && <input type="hidden" name="id" value={expense.id} />}
            <input type="hidden" name="receipt_path" value={receipt} />
            <DialogHeader>
                <DialogTitle>{isEdit ? "Edit expense" : "Add an expense"}</DialogTitle>
                <DialogDescription>
                    {locked
                        ? "It's billed, so only what it was, its category and its receipt can change."
                        : "Something you paid for on this project. Mark it rebillable to pass it on to the client."}
                </DialogDescription>
            </DialogHeader>
            <FieldGroup className="gap-4 py-4">
                <Field data-invalid={!!errors("description")}>
                    <FieldLabel htmlFor={`${idPrefix}-description`}>What it was</FieldLabel>
                    <Input
                        id={`${idPrefix}-description`}
                        name="description"
                        defaultValue={expense?.description ?? ""}
                        placeholder="e.g. Stock photos for the homepage"
                        maxLength={200}
                        autoFocus={!isEdit}
                        aria-invalid={!!errors("description")}
                    />
                    <FieldError errors={errors("description")} />
                </Field>

                {locked ? (
                    <div className="grid gap-2 rounded-control bg-muted/60 px-3.5 py-3">
                        <input type="hidden" name="amount" value={expense.amount} />
                        <input type="hidden" name="currency" value={expense.currency} />
                        <input type="hidden" name="spent_on" value={spentOn} />
                        <input type="hidden" name="rebillable" value="on" />
                        <p className="text-body font-bold tabular-nums">
                            {money(expense.amount, expense.currency, locale)} <span className="font-medium text-muted-foreground">on {shortDate(spentOn, locale, todayISO())}</span>
                        </p>
                        <p className="text-meta font-medium text-muted-foreground">
                            Rebilled on{" "}
                            <Link href={`/invoices/${expense.invoice_id}`} className="font-semibold text-foreground underline underline-offset-4">
                                {invoiceCode ? `${invoiceRef(invoiceCode)}` : "an invoice"}
                            </Link>
                            , so it stays as billed. Voiding that invoice (or deleting it, if it&apos;s a draft) returns it to not invoiced.
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-3">
                            <Field data-invalid={!!errors("amount")}>
                                <FieldLabel htmlFor={`${idPrefix}-amount`}>Amount</FieldLabel>
                                <Input
                                    id={`${idPrefix}-amount`}
                                    name="amount"
                                    type="number"
                                    inputMode="decimal"
                                    min={0}
                                    step="any"
                                    defaultValue={expense?.amount}
                                    placeholder="0.00"
                                    className="tabular-nums"
                                    aria-invalid={!!errors("amount")}
                                />
                                <FieldError errors={errors("amount")} />
                            </Field>
                            <Field data-invalid={!!errors("currency")}>
                                <FieldLabel htmlFor={`${idPrefix}-currency`}>Currency</FieldLabel>
                                <input type="hidden" name="currency" value={expenseCurrency} />
                                <Select value={expenseCurrency} onValueChange={setExpenseCurrency}>
                                    <SelectTrigger id={`${idPrefix}-currency`} className="w-full" aria-invalid={!!errors("currency")}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CURRENCY_OPTIONS.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>{option.value}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FieldError errors={errors("currency")} />
                            </Field>
                        </div>
                        {otherCurrency && (
                            <p className="-mt-2 text-meta font-medium text-muted-foreground">
                                The project is in {currency}, so this stays out of its totals, and it&apos;s added to an invoice by hand.
                            </p>
                        )}
                        <Field data-invalid={!!errors("spent_on")} className="max-w-48">
                            <FieldLabel htmlFor={`${idPrefix}-date`}>Date</FieldLabel>
                            <Input id={`${idPrefix}-date`} name="spent_on" type="date" defaultValue={spentOn} aria-invalid={!!errors("spent_on")} />
                            <FieldError errors={errors("spent_on")} />
                        </Field>
                    </>
                )}

                <Field data-invalid={!!errors("category")}>
                    <FieldLabel htmlFor={`${idPrefix}-category`}>
                        Category <span className="font-medium text-muted-foreground">Optional</span>
                    </FieldLabel>
                    <Input
                        id={`${idPrefix}-category`}
                        name="category"
                        list={`${idPrefix}-categories`}
                        defaultValue={expense?.category ?? ""}
                        maxLength={60}
                        placeholder="e.g. Software"
                        aria-invalid={!!errors("category")}
                    />
                    <datalist id={`${idPrefix}-categories`}>
                        {CATEGORY_SUGGESTIONS.map((category) => <option key={category} value={category} />)}
                    </datalist>
                    <FieldError errors={errors("category")} />
                </Field>

                <Field data-invalid={!!uploadError || !!errors("receipt_path")}>
                    <FieldLabel htmlFor={`${idPrefix}-receipt`}>
                        Receipt <span className="font-medium text-muted-foreground">Optional</span>
                    </FieldLabel>
                    <input
                        ref={fileRef}
                        id={`${idPrefix}-receipt`}
                        type="file"
                        accept={RECEIPT_TYPES.join(",")}
                        className="sr-only"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void pick(file);
                        }}
                    />
                    {receipt ? (
                        <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1">
                            <button
                                type="button"
                                onClick={() => void openReceipt(receipt).catch(() => setUploadError("Couldn't open the receipt. Please try again."))}
                                className="flex min-w-0 items-center gap-2 text-body font-semibold text-primary underline-offset-4 hover:underline"
                            >
                                <FileTextIcon className="size-4 shrink-0" aria-hidden />
                                <span className="truncate">{receiptName ?? "View receipt"}</span>
                            </button>
                            <Button type="button" variant="ghost" className="h-9 rounded-control px-2.5 text-meta font-semibold text-muted-foreground" onClick={() => fileRef.current?.click()} disabled={uploading}>
                                Replace
                            </Button>
                            <Button type="button" variant="ghost" className="h-9 rounded-control px-2.5 text-meta font-semibold text-muted-foreground" onClick={() => { setReceipt(""); setReceiptName(null); }}>
                                <XIcon aria-hidden />Remove
                            </Button>
                        </div>
                    ) : (
                        <Button type="button" variant="outline" className="h-11 w-fit rounded-control" onClick={() => fileRef.current?.click()} disabled={uploading} pending={uploading}>
                            <PaperclipIcon aria-hidden />{uploading ? "Uploading…" : "Attach a receipt"}
                        </Button>
                    )}
                    <FieldDescription>A PDF or a photo, up to 10 MB. Only you can open it.</FieldDescription>
                    {uploadError && <FieldError>{uploadError}</FieldError>}
                    <FieldError errors={errors("receipt_path")} />
                </Field>

                {!locked && (
                    <label className="flex min-h-11 items-start gap-2.5 pt-1">
                        <Checkbox name="rebillable" defaultChecked={expense?.rebillable ?? false} className="mt-0.5 size-5" />
                        <span className="grid gap-0.5">
                            <span className="text-body font-semibold">Rebill to the client</span>
                            <span className="text-meta font-medium text-muted-foreground">It waits to go on the next invoice, at cost.</span>
                        </span>
                    </label>
                )}
                {state.error && !state.fieldErrors && <FieldError>{state.error}</FieldError>}
            </FieldGroup>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
                <Button type="submit" disabled={isPending || uploading} pending={isPending}>
                    {isPending ? "Saving…" : isEdit ? "Save changes" : "Add expense"}
                </Button>
            </DialogFooter>
        </form>
    );
}
