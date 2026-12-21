"use client";

import { useRetained } from "@/hooks/use-retained";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogTrigger,
} from "@/components/ui/dialog";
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
import { headerActionClass, money, panelClass, SectionTitle, shortDate, MetaLine } from "@/components/workroom";
import type { TimeEntry, Task } from "@/types";
import { deleteTimeEntry } from "@/lib/actions/time-entries";
import { ClockIcon, ReceiptIcon } from "lucide-react";
import { RowActions } from "@/components/row-actions";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { unbilledAmount } from "@/lib/helpers/time-entries";
import { todayISO } from "@/lib/money";
import { useServerAction } from "@/hooks/use-server-action";
import { useEntityDialog } from "@/hooks/use-entity-dialog";
import { TimeEntryForm } from "./time-entry-form";
import { EmptyState } from "@/components/empty-state";
import { invoiceRef } from "@/lib/helpers/invoices";

export function ProjectTime({
    projectId,
    timeEntries,
    tasks = [],
    currency,
    billingType,
    locale,
    defaultHourlyRate,
    invoiceCodes = {},
    showLogTime = true,
}: {
    projectId: string;
    timeEntries: TimeEntry[];
    tasks?: Task[];
    currency: string;
    billingType: "fixed" | "hourly";
    locale: string;
    defaultHourlyRate: number | null;
    /** Invoice code per invoice id, to show which invoice billed an entry. */
    invoiceCodes?: Record<string, string>;
    /** Off when the page header already offers Log time, so a phone doesn't stack two of them. */
    showLogTime?: boolean;
}) {
    const {
        isAddOpen,
        openAdd,
        closeAdd,
        editEntity: editingEntry,
        openEdit,
        closeEdit,
        deleteId,
        openDelete,
        closeDelete
    } = useEntityDialog<TimeEntry>();
    // What the edit dialog shows, kept while it animates closed
    const shownEntry = useRetained(editingEntry);

    const [runDeleteTimeEntry, isSubmitting] = useServerAction(deleteTimeEntry);

    const formProps = { projectId, tasks, currency, billingType, defaultHourlyRate, locale };
    const hourly = billingType === "hourly";

    const totalHours = timeEntries.reduce((sum, e) => sum + e.hours, 0);
    // Only hourly work waits to be invoiced; a fixed fee already covers the time logged against it
    const unbilled = hourly ? unbilledAmount(timeEntries) : 0;

    const [deleteError, setDeleteError] = useState<string | null>(null);

    async function handleDelete(id: string) {
        setDeleteError(null);
        const formData = new FormData();
        formData.set("id", id);
        formData.set("project_id", projectId);
        const result = await runDeleteTimeEntry(formData);
        if (result.error) setDeleteError(result.error);
        else closeDelete();
    }

    const today = todayISO();
    const sorted = [...timeEntries].sort((a, b) => b.entry_date.localeCompare(a.entry_date));
    const m = (amount: number) => money(amount, currency, locale);
    const h = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2).replace(/0$/, "")} h`;
    const entryName = (entry: TimeEntry) => `the ${h(Number(entry.hours))} on ${shortDate(entry.entry_date, locale, today)}`;
    const deleting = deleteId ? timeEntries.find((entry) => entry.id === deleteId) : undefined;

    return (
        <section aria-labelledby="project-time" className={panelClass}>
            {/* Top-aligned: the title sits where it does in a panel without a button (Schedule), and the 40px button keeps its place */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <SectionTitle id="project-time">Time</SectionTitle>
                    {timeEntries.length > 0 && (
                        <MetaLine className="mt-0.5 flex-wrap text-body font-medium text-muted-foreground tabular-nums">
                            <span>{h(totalHours)} logged</span>
                            {unbilled > 0 && <span className="font-bold text-primary">{m(unbilled)} not invoiced</span>}
                            {!hourly && <span>Covered by the fixed fee</span>}
                        </MetaLine>
                    )}
                </div>
                {(unbilled > 0 || showLogTime) && (
                <div className="flex w-full flex-wrap gap-2 *:flex-1 @xl:w-auto @xl:*:flex-none">
                    {unbilled > 0 && (
                        <Button variant="outline" asChild className={headerActionClass}>
                            <Link href={`/invoices/new?project=${projectId}&time=unbilled`}><ReceiptIcon aria-hidden />Invoice {m(unbilled)} of time</Link>
                        </Button>
                    )}
                    {showLogTime && (
                        <Dialog open={isAddOpen} onOpenChange={(open) => (open ? openAdd() : closeAdd())}>
                            <DialogTrigger asChild>
                                <Button className={headerActionClass}><ClockIcon aria-hidden />Log time</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <TimeEntryForm {...formProps} onDone={closeAdd} />
                            </DialogContent>
                        </Dialog>
                    )}
                </div>
                )}
            </div>
                {timeEntries.length === 0 ? (
                    <EmptyState size="compact" art="time" title={showLogTime ? "No time logged" : "No time logged yet"}>
                        {/* showLogTime marks a completed or archived project: the work is behind it */}
                        {showLogTime
                            ? <>Nothing was logged while the work ran. Log time here if you want the record complete.</>
                            : hourly
                            ? <>Log hours as you work; billable time waits here until it&apos;s invoiced.</>
                            : <>Log hours as you work to see the effort against your estimate. The fixed fee covers them, so they&apos;re never billed on their own.</>}
                    </EmptyState>
                ) : (
                    <>
                        <ul className="mt-2">
                            {sorted.map((entry) => (
                                <li key={entry.id} className="grid grid-cols-[4rem_minmax(0,1fr)_auto_auto] items-center gap-x-3.5 border-t py-3.5 first:border-t-0 @xl:grid-cols-[4.5rem_minmax(0,1fr)_auto_auto]">
                                    <span className="text-body font-semibold text-muted-foreground">{shortDate(entry.entry_date, locale, today)}</span>
                                    <span className="min-w-0">
                                        <span className="block truncate text-title font-bold">{entry.description || "Untitled work"}</span>
                                        <MetaLine className="text-meta font-medium text-muted-foreground tabular-nums">
                                            <span className="shrink-0 whitespace-nowrap">{h(Number(entry.hours))} × {m(Number(entry.rate))}</span>
                                            {entry.invoice_id ? (
                                                <Link href={`/invoices/${entry.invoice_id}`} className="truncate font-semibold text-foreground underline-offset-4 hover:underline">
                                                    {invoiceCodes[entry.invoice_id] ? `On ${invoiceRef(invoiceCodes[entry.invoice_id])}` : "Invoiced"}
                                                </Link>
                                            ) : !hourly ? (
                                                // Covered by the fee: the amount is what the hours cost at your rate, not a charge
                                                <span className="shrink-0 whitespace-nowrap">Your cost</span>
                                            ) : entry.billable ? (
                                                <span className="truncate font-semibold text-primary">Not invoiced</span>
                                            ) : (
                                                <span className="truncate">Not billable</span>
                                            )}
                                        </MetaLine>
                                    </span>
                                    {/* Not billable: the amount is only what the hours are worth, so it steps back */}
                                    <span className={cn("text-right text-title font-bold whitespace-nowrap tabular-nums", hourly && entry.billable === false && "font-semibold text-muted-foreground")}>{m(Number(entry.hours) * Number(entry.rate))}</span>
                                    {/* Billed time belongs to its invoice; it's released by voiding or deleting that */}
                                    <RowActions
                                        name={entryName(entry)}
                                        onEdit={() => openEdit(entry)}
                                        onDelete={entry.invoice_id ? undefined : () => openDelete(entry.id)}
                                        desktopClassName="@xl:w-[7.25rem]"
                                    />
                                </li>
                            ))}
                        </ul>

                        {/* Edit entry dialog */}
                        <Dialog open={!!editingEntry} onOpenChange={(open) => !open && closeEdit()}>
                            <DialogContent>
                                {shownEntry && (
                                    <TimeEntryForm key={shownEntry.id} {...formProps} entry={shownEntry} invoiceCode={shownEntry.invoice_id ? invoiceCodes[shownEntry.invoice_id] : undefined} onDone={closeEdit} />
                                )}
                            </DialogContent>
                        </Dialog>

                        {/* Delete confirmation */}
                        <AlertDialog
                            open={!!deleteId}
                            onOpenChange={(open) => {
                                if (!open) {
                                    setDeleteError(null);
                                    closeDelete();
                                }
                            }}
                        >
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Delete this time entry?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        {deleting
                                            ? <>{h(Number(deleting.hours))} on {shortDate(deleting.entry_date, locale, today)}{deleting.description ? <> (&ldquo;{deleting.description}&rdquo;)</> : null} is removed for good, and the hours logged go down with it.</>
                                            : "It's removed for good."}
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                {deleteError && <p className="text-body text-destructive" role="alert">{deleteError}</p>}
                                <AlertDialogFooter>
                                    <AlertDialogCancel onClick={closeDelete}>Keep it</AlertDialogCancel>
                                    <AlertDialogAction
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (deleteId) handleDelete(deleteId);
                                        }}
                                        disabled={isSubmitting}
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                        {isSubmitting ? "Deleting…" : "Delete entry"}
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </>
                )}
        </section>
    );
}
