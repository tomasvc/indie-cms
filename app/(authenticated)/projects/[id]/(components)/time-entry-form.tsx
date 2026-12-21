"use client";

import { useState, type ReactNode } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { Task, TimeEntry } from "@/types";
import { createTimeEntry, updateTimeEntry } from "@/lib/actions/time-entries";
import { NO_TASK_VALUE } from "@/lib/schemas/time-entry";
import { useFormAction } from "@/hooks/use-form-action";
import { money, shortDate } from "@/components/workroom";
import { todayISO } from "@/lib/money";
import { invoiceRef } from "@/lib/helpers/invoices";

export function TimeEntryForm({
    projectId,
    tasks,
    currency,
    billingType,
    defaultHourlyRate,
    invoiceCode,
    entry,
    onDone,
    onSaved,
    leadingFields,
    locale = "en",
}: {
    projectId: string;
    tasks: Task[];
    currency: string;
    /** Hourly projects bill their time; on a fixed-fee project the fee covers it. */
    billingType: "fixed" | "hourly";
    /** The rate new time starts at, or null when there's none in this project's currency yet. */
    defaultHourlyRate: number | null;
    /** The invoice an entry is billed on, which fixes its hours, date and rate. */
    invoiceCode?: string;
    entry?: TimeEntry;
    onDone: () => void;
    /** Called with the submitted fields after a successful save, before `onDone`. */
    onSaved?: (formData: FormData) => void;
    /** Rendered above the entry fields, below the dialog header. */
    leadingFields?: ReactNode;
    locale?: string;
}) {
    const isEdit = !!entry;
    const { state, isPending, onSubmit, errors } = useFormAction(isEdit ? updateTimeEntry : createTimeEntry, {
        onSuccess: (formData) => {
            onSaved?.(formData);
            onDone();
        },
    });
    const idPrefix = isEdit ? "edit-entry" : "new-entry";
    const rate = entry?.rate ?? defaultHourlyRate;
    // No rate in this project's currency yet: ask for one, and keep it on the project for next time
    const needsRate = rate === null;
    const locked = !!entry?.invoice_id;
    const hourly = billingType === "hourly";
    // The rate is settled on the project; editing it is the exception, so it starts as text
    const [rateOpen, setRateOpen] = useState(false);
    const showRate = !locked && (needsRate || rateOpen || !!errors("rate"));
    const entryDate = entry?.entry_date?.split("T")[0] ?? format(new Date(), "yyyy-MM-dd");

    return (
        <form onSubmit={onSubmit} noValidate>
            <input type="hidden" name="project_id" value={projectId} />
            {entry && <input type="hidden" name="id" value={entry.id} />}
            <DialogHeader>
                <DialogTitle>{isEdit ? "Edit time entry" : "Log time"}</DialogTitle>
                <DialogDescription className="sr-only">
                    {locked
                        ? "This time is billed, so only its description and task can change."
                        : isEdit ? "Change this entry's hours, date, rate or notes." : "Hours and date are required; everything else is optional."}
                </DialogDescription>
            </DialogHeader>
            <FieldGroup className="gap-4 py-4">
                {leadingFields}
                {locked ? (
                    <div className="grid gap-3 rounded-control bg-muted/60 px-3.5 py-3">
                        <input type="hidden" name="hours" value={entry.hours} />
                        <input type="hidden" name="entry_date" value={entryDate} />
                        <input type="hidden" name="rate" value={entry.rate} />
                        <input type="hidden" name="billable" value={entry.billable === false ? "" : "on"} />
                        <dl className="grid grid-cols-3 gap-3">
                            <LockedFact label="Hours" value={String(entry.hours)} />
                            <LockedFact label="Date" value={shortDate(entryDate, locale, todayISO())} />
                            <LockedFact label="Rate" value={money(entry.rate, currency, locale)} />
                        </dl>
                        <p className="text-meta font-medium text-muted-foreground">
                            Billed on{" "}
                            <Link href={`/invoices/${entry.invoice_id}`} className="font-semibold text-foreground underline underline-offset-4">
                                {invoiceCode ? `${invoiceRef(invoiceCode)}` : "an invoice"}
                            </Link>
                            , so these stay as the client was billed. To change them, void that invoice (or delete it, if it&apos;s still a draft), which returns the time to unbilled.
                        </p>
                    </div>
                ) : (
                <div className="grid grid-cols-2 gap-4">
                    <Field data-invalid={!!errors("hours")}>
                        <FieldLabel htmlFor={`${idPrefix}-hours`}>Hours</FieldLabel>
                        <Input
                            id={`${idPrefix}-hours`}
                            name="hours"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step={0.25}
                            required
                            defaultValue={entry?.hours}
                            placeholder="0"
                            aria-invalid={!!errors("hours")}
                        />
                        <FieldError errors={errors("hours")} />
                    </Field>
                    <Field data-invalid={!!errors("entry_date")}>
                        <FieldLabel htmlFor={`${idPrefix}-date`}>Date</FieldLabel>
                        <Input
                            id={`${idPrefix}-date`}
                            name="entry_date"
                            type="date"
                            required
                            defaultValue={entryDate}
                            aria-invalid={!!errors("entry_date")}
                        />
                        <FieldError errors={errors("entry_date")} />
                    </Field>
                </div>
                )}
                {locked ? null : showRate ? (
                    <Field data-invalid={!!errors("rate")}>
                        <FieldLabel htmlFor={`${idPrefix}-rate`}>{hourly ? "Rate per hour" : "Value per hour"} ({currency})</FieldLabel>
                        {needsRate && (
                            <FieldDescription>
                                {hourly
                                    ? `This project has no hourly rate in ${currency} yet. It's kept for the time you log next.`
                                    : `Your time on this project is valued in ${currency}, against the fee. It's kept for the time you log next.`}
                            </FieldDescription>
                        )}
                        <Input
                            id={`${idPrefix}-rate`}
                            name="rate"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step={0.01}
                            autoFocus={!needsRate}
                            required={needsRate}
                            defaultValue={rate ?? undefined}
                            placeholder={needsRate ? undefined : "0"}
                            aria-invalid={!!errors("rate")}
                        />
                        {needsRate && <input type="hidden" name="save_rate" value="on" />}
                        <FieldError errors={errors("rate")} />
                    </Field>
                ) : (
                    <p className="-mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-meta font-medium text-muted-foreground">
                        <input type="hidden" name="rate" value={rate ?? 0} />
                        <span>
                            {hourly ? "At " : "Valued at "}
                            <span className="tabular-nums text-foreground">{money(rate ?? 0, currency, locale)}</span> an hour
                            {hourly ? "" : ". The fixed fee covers it."}
                        </span>
                        <button
                            type="button"
                            onClick={() => setRateOpen(true)}
                            className="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                        >
                            Change rate
                        </button>
                    </p>
                )}
                <Field data-invalid={!!errors("description")}>
                    <FieldLabel htmlFor={`${idPrefix}-description`}>
                        Description <span className="font-medium text-muted-foreground">Optional</span>
                    </FieldLabel>
                    <Textarea
                        id={`${idPrefix}-description`}
                        name="description"
                        defaultValue={entry?.description ?? ""}
                        placeholder="What did you work on?"
                        className="min-h-[72px]"
                        aria-invalid={!!errors("description")}
                    />
                    <FieldError errors={errors("description")} />
                </Field>
                {tasks.length > 0 && (
                    <Field data-invalid={!!errors("task_id")}>
                        <FieldLabel htmlFor={`${idPrefix}-task`}>
                            Task <span className="font-medium text-muted-foreground">Optional</span>
                        </FieldLabel>
                        <Select name="task_id" defaultValue={entry?.task_id ?? NO_TASK_VALUE}>
                            <SelectTrigger id={`${idPrefix}-task`} className="w-full" aria-invalid={!!errors("task_id")}>
                                <SelectValue placeholder="None" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={NO_TASK_VALUE}>None</SelectItem>
                                {tasks.map((t) => (
                                    <SelectItem key={t.id} value={t.id}>
                                        {t.title}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError errors={errors("task_id")} />
                    </Field>
                )}
                {locked ? null : hourly ? (
                    <div className="flex items-center gap-2">
                        <Checkbox id={`${idPrefix}-billable`} name="billable" defaultChecked={entry?.billable ?? true} />
                        <label htmlFor={`${idPrefix}-billable`} className="text-body font-medium">
                            Billable
                        </label>
                    </div>
                ) : (
                    // Fixed-fee time is never billed on its own; the flag is kept for if the project turns hourly
                    <input type="hidden" name="billable" value={entry?.billable === false ? "" : "on"} />
                )}
                {state.error && !state.fieldErrors && <FieldError>{state.error}</FieldError>}
            </FieldGroup>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isPending} pending={isPending}>
                    {isPending ? "Saving…" : isEdit ? "Save changes" : "Log time"}
                </Button>
            </DialogFooter>
        </form>
    );
}

function LockedFact({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0">
            <dt className="text-meta font-medium text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-body font-bold whitespace-nowrap tabular-nums">{value}</dd>
        </div>
    );
}
