"use client";

import { useRetained } from "@/hooks/use-retained";
import { useState } from "react";
import Link from "next/link";
import { PaperclipIcon, PlusIcon, ReceiptIcon } from "lucide-react";
import { RowActions } from "@/components/row-actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/empty-state";
import { headerActionClass, MetaLine, money, panelClass, SectionTitle, shortDate } from "@/components/workroom";
import { useEntityDialog } from "@/hooks/use-entity-dialog";
import { useServerAction } from "@/hooks/use-server-action";
import { deleteExpense } from "@/lib/actions/expenses";
import { expenseTally } from "@/lib/helpers/expenses";
import { todayISO } from "@/lib/money";
import { openReceipt } from "@/lib/receipts";
import type { Expense } from "@/types";
import { ExpenseForm } from "./expense-form";
import { invoiceRef } from "@/lib/helpers/invoices";

/**
 * What the freelancer paid for on a project. Totals stay in the project's currency; an expense in
 * another one is listed in its own and counted apart. Rebillable ones wait for an invoice, at cost.
 */
export function ProjectExpenses({ projectId, expenses, currency, locale, invoiceCodes = {} }: {
    projectId: string;
    expenses: Expense[];
    currency: string;
    locale: string;
    /** Invoice code per invoice id, to show which invoice rebilled an expense. */
    invoiceCodes?: Record<string, string>;
}) {
    const { isAddOpen, openAdd, closeAdd, editEntity: editing, openEdit, closeEdit, deleteId, openDelete, closeDelete } = useEntityDialog<Expense>();
    // What the edit dialog shows, kept while it animates closed
    const shownExpense = useRetained(editing);
    const [runDelete, isDeleting] = useServerAction(deleteExpense);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [receiptError, setReceiptError] = useState<string | null>(null);

    const tally = expenseTally(expenses, currency);
    const today = todayISO();
    const m = (amount: number, code = currency) => money(amount, code, locale);
    const deleting = deleteId ? expenses.find((expense) => expense.id === deleteId) : undefined;
    // Newest first, like the time entries
    const sorted = [...expenses].sort((a, b) => b.spent_on.localeCompare(a.spent_on));

    async function handleDelete(id: string) {
        setDeleteError(null);
        const formData = new FormData();
        formData.set("id", id);
        const result = await runDelete(formData);
        if (result.error) setDeleteError(result.error);
        else closeDelete();
    }

    return (
        <section aria-labelledby="project-expenses" className={panelClass}>
            {/* Top-aligned: the title sits where it does in a panel without a button (Schedule), and the 40px button keeps its place */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <SectionTitle id="project-expenses">Expenses</SectionTitle>
                    {expenses.length > 0 && (
                        <MetaLine className="mt-0.5 flex-wrap text-body font-medium text-muted-foreground tabular-nums">
                            {tally.total > 0 && <span>{m(tally.total)} spent</span>}
                            {/* Of the total: the Money column counts only your own share, "not counting" what's rebilled */}
                            {tally.toRebill > 0 && <span className="font-bold text-primary">{m(tally.toRebill)}{tally.total > 0 ? " of it" : ""} to rebill</span>}
                            {tally.otherCurrency > 0 && <span>{tally.otherCurrency} in another currency</span>}
                        </MetaLine>
                    )}
                </div>
                <div className="flex w-full flex-wrap gap-2 *:flex-1 @xl:w-auto @xl:*:flex-none">
                    <Dialog open={isAddOpen} onOpenChange={(open) => (open ? openAdd() : closeAdd())}>
                        <DialogTrigger asChild>
                            <Button className={headerActionClass}><PlusIcon aria-hidden />Add expense</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <ExpenseForm projectId={projectId} currency={currency} locale={locale} onDone={closeAdd} />
                        </DialogContent>
                    </Dialog>
                    {tally.toRebill > 0 && (
                        <Button variant="outline" asChild className={headerActionClass}>
                            <Link href={`/invoices/new?project=${projectId}&expenses=unbilled`}><ReceiptIcon aria-hidden />Invoice {m(tally.toRebill)} of expenses</Link>
                        </Button>
                    )}
                </div>
            </div>

            {expenses.length === 0 ? (
                <EmptyState size="compact" art="expenses" title="No expenses yet">
                    Note what you pay for on this project, like fonts, stock or printing, with the receipt. Mark one rebillable and it waits for the next invoice, at cost.
                </EmptyState>
            ) : (
                <>
                    {receiptError && <p role="alert" className="mt-2 text-meta font-medium text-destructive">{receiptError}</p>}
                    <ul className="mt-2">
                        {sorted.map((expense) => {
                            const elsewhere = expense.currency !== currency;
                            return (
                                <li key={expense.id} className="grid grid-cols-[4rem_minmax(0,1fr)_auto_auto] items-center gap-x-3.5 border-t py-3.5 first:border-t-0 @xl:grid-cols-[4.5rem_minmax(0,1fr)_auto_auto]">
                                    <span className="text-body font-semibold text-muted-foreground">{shortDate(expense.spent_on, locale, today)}</span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-title font-bold">{expense.description}</span>
                                        <MetaLine className="text-meta font-medium text-muted-foreground">
                                            {expense.category && <span className="min-w-12 truncate">{expense.category}</span>}
                                            {expense.invoice_id ? (
                                                <Link href={`/invoices/${expense.invoice_id}`} className="shrink-0 font-semibold whitespace-nowrap text-foreground underline-offset-4 hover:underline">
                                                    {invoiceCodes[expense.invoice_id] ? `On ${invoiceRef(invoiceCodes[expense.invoice_id])}` : "Rebilled"}
                                                </Link>
                                            ) : expense.rebillable ? (
                                                <span className="shrink-0 font-semibold whitespace-nowrap text-primary">{elsewhere ? "Rebill by hand" : "Not invoiced"}</span>
                                            ) : (
                                                <span className="shrink-0 whitespace-nowrap">Your cost</span>
                                            )}
                                        </MetaLine>
                                    </span>
                                    <span className="text-right text-title font-bold whitespace-nowrap tabular-nums">{m(expense.amount, expense.currency)}</span>
                                    {/* Fixed width when beside the amount, so amounts line up whichever actions a row has.
                                        A rebilled expense belongs to its invoice; voiding or deleting that releases it */}
                                    <RowActions
                                        name={expense.description}
                                        onEdit={() => openEdit(expense)}
                                        onDelete={expense.invoice_id ? undefined : () => openDelete(expense.id)}
                                        extra={expense.receipt_path ? {
                                            label: "Open receipt",
                                            icon: <PaperclipIcon className="size-4" aria-hidden />,
                                            onSelect: () => {
                                                setReceiptError(null);
                                                void openReceipt(expense.receipt_path!).catch(() => setReceiptError("Couldn't open that receipt. Please try again."));
                                            },
                                        } : undefined}
                                        desktopClassName="@xl:w-[7.25rem]"
                                    />
                                </li>
                            );
                        })}
                    </ul>

                    <Dialog open={!!editing} onOpenChange={(open) => !open && closeEdit()}>
                        <DialogContent>
                            {shownExpense && (
                                <ExpenseForm
                                    projectId={projectId}
                                    currency={currency}
                                    locale={locale}
                                    key={shownExpense.id}
                                    expense={shownExpense}
                                    invoiceCode={shownExpense.invoice_id ? invoiceCodes[shownExpense.invoice_id] : undefined}
                                    onDone={closeEdit}
                                />
                            )}
                        </DialogContent>
                    </Dialog>

                    <AlertDialog
                        open={!!deleteId}
                        onOpenChange={(open) => {
                            if (open) return;
                            setDeleteError(null);
                            closeDelete();
                        }}
                    >
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    {deleting ? <>&ldquo;{deleting.description}&rdquo; ({m(deleting.amount, deleting.currency)}) is removed for good</> : "It's removed for good"}
                                    {deleting?.receipt_path ? ", along with its receipt." : "."}
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            {deleteError && <p className="text-body text-destructive" role="alert">{deleteError}</p>}
                            <AlertDialogFooter>
                                <AlertDialogCancel>Keep it</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={(event) => {
                                        event.preventDefault();
                                        if (deleteId) void handleDelete(deleteId);
                                    }}
                                    disabled={isDeleting}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                    {isDeleting ? "Deleting…" : "Delete expense"}
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </>
            )}
        </section>
    );
}
