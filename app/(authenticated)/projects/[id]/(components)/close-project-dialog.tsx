"use client";

import { useEffect, useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { invoicesQuery } from "@/lib/queries/invoices";
import { projectMilestonesQuery } from "@/lib/queries/milestones";
import { projectExpensesQuery } from "@/lib/queries/expenses";
import { projectTasksQuery } from "@/lib/queries/tasks";
import { projectTimeEntriesQuery } from "@/lib/queries/time-entries";
import Link from "next/link";
import { toast } from "@/components/ui/toast";
import { CalendarCheckIcon, ClockIcon, FileTextIcon, ListChecksIcon, PaperclipIcon, ReceiptTextIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { IconTile, money, moneyTotals } from "@/components/workroom";
import { useFormAction } from "@/hooks/use-form-action";
import { closeProject } from "@/lib/actions/projects";
import { expenseTally, rebilledByInvoice } from "@/lib/helpers/expenses";
import { feeTally, invoiceBalance, invoiceFeeNet, isOutstanding, invoiceRef } from "@/lib/helpers/invoices";
import { unbilledAmount } from "@/lib/helpers/time-entries";
import { currencyOf, sumByCurrency, todayISO } from "@/lib/money";
import type { Expense, Invoice, Milestone, Project, Task, TimeEntry } from "@/types";

/** What's still open on a project as it closes. */
export function closingState(project: Project, tasks: Task[], timeEntries: TimeEntry[], invoices: Invoice[], milestones: Milestone[] = [], expenses: Expense[] = []) {
    const currency = project.currency || "USD";
    const fixed = project.billing_type !== "hourly";
    const passThrough = rebilledByInvoice(expenses);
    const tally = feeTally(project, invoices, passThrough);
    const feeLeft = fixed && tally.fee > 0 ? tally.left : 0;
    const unpaid = invoices.filter(isOutstanding);
    return {
        feeLeft,
        /** Part of feeLeft already in an unsent draft: send it rather than bill it again. */
        feeInDraft: Math.min(tally.drafted, feeLeft),
        feeDraft: feeLeft > 0 && tally.drafted > 0 ? invoices.find((invoice) => invoice.status === "draft" && currencyOf(invoice, currency) === currency && invoiceFeeNet(invoice, passThrough) > 0) ?? null : null,
        unbilledTime: fixed ? 0 : unbilledAmount(timeEntries),
        unpaid,
        owed: sumByCurrency(unpaid, invoiceBalance, (invoice) => currencyOf(invoice, currency)),
        openTasks: tasks.filter((task) => task.status !== "done").length,
        openMilestones: milestones.filter((milestone) => !milestone.reached_on).length,
        /** Rebillable expenses in the project currency that no invoice carries yet. */
        expensesToRebill: expenseTally(expenses, currency).toRebill,
    };
}

/**
 * The closing checklist. Completing a project is when its money gets secured, not when it
 * disappears: the fee left to invoice (bill it, or write it off with a reason), unbilled time,
 * expenses to rebill, unpaid invoices, open tasks, and the day it finished. Anything left open stays in Needs attention.
 * `alreadyCompleted` is the same list after the project was marked completed elsewhere.
 */
export function CloseProjectDialog({ project, tasks, milestones, timeEntries, expenses = [], invoices, locale, alreadyCompleted = false, open: dialogOpen = true, onOpenChange }: {
    project: Project;
    tasks: Task[];
    milestones: Milestone[];
    timeEntries: TimeEntry[];
    expenses?: Expense[];
    invoices: Invoice[];
    locale: string;
    alreadyCompleted?: boolean;
    /** False while it animates closed (see DialogExit). */
    open?: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const ids = useId();
    const currency = project.currency || "USD";
    const m = (amount: number) => money(amount, currency, locale);
    const open = closingState(project, tasks, timeEntries, invoices, milestones, expenses);
    // A write-off half typed survives following a link out (to create the final invoice) and coming back
    const draftKey = `close-out:${project.id}`;
    const [draft] = useState(() => readDraft(draftKey));
    const [writeOff, setWriteOff] = useState(draft?.writeOff ?? false);
    const [writeOffAmount, setWriteOffAmount] = useState(draft?.amount ?? String(open.feeLeft - open.feeInDraft || open.feeLeft));
    const [writeOffReason, setWriteOffReason] = useState(draft?.reason ?? "");
    useEffect(() => {
        try {
            if (writeOff || writeOffReason) sessionStorage.setItem(draftKey, JSON.stringify({ writeOff, amount: writeOffAmount, reason: writeOffReason }));
            else sessionStorage.removeItem(draftKey);
        } catch {}
    }, [draftKey, writeOff, writeOffAmount, writeOffReason]);
    // Off until asked: ticking everything off rewrites the record, so it names what it would mark
    const [finishTasks, setFinishTasks] = useState(false);
    const openTaskTitles = tasks.filter((task) => task.status !== "done").map((task) => task.title);
    const openMilestoneTitles = milestones.filter((milestone) => !milestone.reached_on).map((milestone) => milestone.title);
    const { state, isPending, onSubmit, errors } = useFormAction(closeProject, {
        onSuccess: () => {
            try { sessionStorage.removeItem(draftKey); } catch {}
            onOpenChange(false);
            toast(alreadyCompleted ? `${project.title} is closed out` : `${project.title} is completed`);
        },
    });
    // A field error only shows beside a field that's on screen; anything else surfaces as the form's error
    const shownFieldError = ["completed_on", ...(writeOff ? ["write_off_amount", "write_off_reason"] : [])].some((name) => errors(name));
    const nothingOpen = open.feeLeft === 0 && open.unbilledTime === 0 && open.expensesToRebill === 0 && open.unpaid.length === 0 && open.openTasks === 0 && open.openMilestones === 0;
    const [finishedOn, setFinishedOn] = useState(project.completed_date?.slice(0, 10) || todayISO());
    // The date field shows the browser's own format (07/11/2026 reads two ways), so it's spelled out beside it
    const finishedOnWords = /^\d{4}-\d{2}-\d{2}$/.test(finishedOn)
        ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${finishedOn}T00:00:00`))
        : null;
    // The button says what it will do, most of all when it writes money off
    const writeOffNumber = Number(writeOffAmount);
    const submitLabel = writeOff && writeOffNumber > 0
        ? `Write off ${m(writeOffNumber)} and ${alreadyCompleted ? "close out" : "complete"}`
        : alreadyCompleted ? "Close out" : "Complete project";

    return (
        <Dialog open={dialogOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <form onSubmit={onSubmit} noValidate>
                    <input type="hidden" name="id" value={project.id} />
                    <DialogHeader>
                        <DialogTitle>{alreadyCompleted ? `Close out ${project.title}` : `Complete ${project.title}?`}</DialogTitle>
                        <DialogDescription>
                            {nothingOpen
                                ? "Everything is invoiced, paid and ticked off."
                                : alreadyCompleted
                                  ? "It's marked completed. Here's what's still open; anything you leave stays in Needs attention."
                                  : "Here's what's still open. Anything you leave stays in Needs attention until it's settled."}
                        </DialogDescription>
                    </DialogHeader>

                    <ul className="my-4 grid">
                        {open.feeLeft > 0 && (
                            <Item icon={<ReceiptTextIcon />} title={`${m(open.feeLeft)} of the fee isn't invoiced`}>
                                {open.feeDraft && (
                                    <p className="mb-1 text-body font-medium text-muted-foreground">{m(open.feeInDraft)} of it is in draft {invoiceRef(open.feeDraft.code)}, not sent yet.</p>
                                )}
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                    {open.feeDraft && (
                                        <Link href={`/invoices/${open.feeDraft.id}`} className="text-body font-semibold text-primary underline-offset-4 hover:underline">
                                            Open {invoiceRef(open.feeDraft.code)}
                                        </Link>
                                    )}
                                    {open.feeLeft - open.feeInDraft > 0 && (
                                        <Link href={`/invoices/new?project=${project.id}&final=1`} className="text-body font-semibold text-primary underline-offset-4 hover:underline">
                                            {open.feeDraft ? "Invoice the rest" : "Create the final invoice"}
                                        </Link>
                                    )}
                                    <label className="flex min-h-11 items-center gap-2.5 text-body font-semibold">
                                        <Checkbox name="write_off" checked={writeOff} onCheckedChange={(value) => setWriteOff(value === true)} className="size-5" />
                                        Write it off
                                    </label>
                                </div>
                                {writeOff && (
                                    <div className="mt-2 grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                                        <Field data-invalid={!!errors("write_off_amount")}>
                                            <FieldLabel htmlFor={`${ids}-amount`}>Amount</FieldLabel>
                                            <div className="relative">
                                                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-body font-semibold text-muted-foreground" aria-hidden>{currency}</span>
                                                <Input id={`${ids}-amount`} name="write_off_amount" type="number" inputMode="decimal" min={0} max={open.feeLeft} step="any" value={writeOffAmount} onChange={(event) => setWriteOffAmount(event.target.value)} className="pl-14 tabular-nums" aria-invalid={!!errors("write_off_amount")} />
                                            </div>
                                            <FieldError errors={errors("write_off_amount")} />
                                        </Field>
                                        <Field data-invalid={!!errors("write_off_reason")}>
                                            <FieldLabel htmlFor={`${ids}-reason`}>Why</FieldLabel>
                                            <Textarea id={`${ids}-reason`} name="write_off_reason" rows={2} maxLength={500} value={writeOffReason} onChange={(event) => setWriteOffReason(event.target.value)} placeholder="e.g. Phase 3 dropped by agreement" className="min-h-11" aria-invalid={!!errors("write_off_reason")} />
                                            <FieldError errors={errors("write_off_reason")} />
                                        </Field>
                                    </div>
                                )}
                            </Item>
                        )}
                        {open.unbilledTime > 0 && (
                            <Item icon={<ClockIcon />} title={`${m(open.unbilledTime)} of time isn't invoiced`}>
                                <Link href={`/invoices/new?project=${project.id}&time=unbilled`} className="text-body font-semibold text-primary underline-offset-4 hover:underline">
                                    Invoice the time
                                </Link>
                            </Item>
                        )}
                        {open.expensesToRebill > 0 && (
                            <Item icon={<PaperclipIcon />} title={`${m(open.expensesToRebill)} of expenses to rebill`}>
                                <Link href={`/invoices/new?project=${project.id}&expenses=unbilled`} className="text-body font-semibold text-primary underline-offset-4 hover:underline">
                                    Invoice the expenses
                                </Link>
                            </Item>
                        )}
                        {open.unpaid.length > 0 && (
                            <Item icon={<FileTextIcon />} title={`${open.unpaid.length} ${open.unpaid.length === 1 ? "invoice is" : "invoices are"} unpaid: ${moneyTotals(open.owed, locale, currency)}`}>
                                <Link href={`/projects/${project.id}?tab=invoices`} className="text-body font-semibold text-primary underline-offset-4 hover:underline">
                                    See the invoices
                                </Link>
                            </Item>
                        )}
                        {(open.openTasks > 0 || open.openMilestones > 0) && (
                            <Item icon={<ListChecksIcon />} title={unfinishedTitle(open.openTasks, open.openMilestones)}>
                                <label className="flex min-h-11 items-start gap-2.5 py-2.5 text-body font-semibold">
                                    <Checkbox name="finish_open_tasks" checked={finishTasks} onCheckedChange={(value) => setFinishTasks(value === true)} className="mt-px size-5 shrink-0" />
                                    <span>
                                        Mark{" "}
                                        {[
                                            openTaskTitles.length > 0 ? `${nameList(openTaskTitles)} done` : "",
                                            openMilestoneTitles.length > 0 ? `${nameList(openMilestoneTitles)} reached` : "",
                                        ].filter(Boolean).join(" and ")}
                                        , on the day it finished
                                    </span>
                                </label>
                            </Item>
                        )}
                        <Item icon={<CalendarCheckIcon />} title="Finished on">
                            <Field data-invalid={!!errors("completed_on")} className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
                                <Input id={`${ids}-date`} name="completed_on" type="date" aria-label="Finished on" value={finishedOn} onChange={(event) => setFinishedOn(event.target.value)} max={todayISO()} className="w-48" aria-invalid={!!errors("completed_on")} aria-describedby={finishedOnWords ? `${ids}-date-words` : undefined} />
                                {finishedOnWords && <span id={`${ids}-date-words`} className="text-body font-medium text-muted-foreground">{finishedOnWords}</span>}
                                <FieldError errors={errors("completed_on")} />
                            </Field>
                        </Item>
                    </ul>

                    {state.error && !shownFieldError && <FieldError>{state.error}</FieldError>}
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{alreadyCompleted ? "Later" : "Not yet"}</Button>
                        <Button type="submit" disabled={isPending} pending={isPending}>
                            {isPending ? "Saving…" : submitLabel}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function Item({ icon, title, done, children }: { icon: React.ReactNode; title: string; done?: boolean; children: React.ReactNode }) {
    return (
        <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3.5 border-t py-3.5 first:border-t-0">
            <IconTile tone={done ? "ok" : "muted"}>{icon}</IconTile>
            <div className="min-w-0">
                <p className="text-body font-bold">{title}</p>
                <div className="mt-1">{children}</div>
            </div>
        </li>
    );
}

/** "A", "A and B", "A, B and C", or "A, B and 3 more", each name quoted. */
function nameList(names: string[], max = 3) {
    const quoted = names.map((name) => `“${name}”`);
    if (quoted.length <= max) return quoted.length === 1 ? quoted[0] : `${quoted.slice(0, -1).join(", ")} and ${quoted.at(-1)}`;
    return `${quoted.slice(0, max - 1).join(", ")} and ${quoted.length - (max - 1)} more`;
}

function readDraft(key: string): { writeOff: boolean; amount: string; reason: string } | null {
    try {
        const raw = typeof window === "undefined" ? null : sessionStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function unfinishedTitle(tasks: number, milestones: number) {
    const parts = [
        tasks > 0 ? `${tasks} open ${tasks === 1 ? "task" : "tasks"}` : "",
        milestones > 0 ? `${milestones} ${milestones === 1 ? "milestone" : "milestones"} not reached` : "",
    ].filter(Boolean);
    return parts.join(" and ");
}

/** The checklist for a project whose details aren't loaded yet (the kanban): it fetches them first. */
export function CloseProjectDialogLoader({ project, locale, open = true, onOpenChange }: { project: Project; locale: string; open?: boolean; onOpenChange: (open: boolean) => void }) {
    const { data: tasks } = useQuery(projectTasksQuery(project.id));
    const { data: milestones } = useQuery(projectMilestonesQuery(project.id));
    const { data: timeEntries } = useQuery(projectTimeEntriesQuery(project.id));
    const { data: expenses } = useQuery(projectExpensesQuery(project.id));
    const { data: invoices } = useQuery({ ...invoicesQuery, select: (all) => all.filter((invoice) => invoice.project_id === project.id) });
    if (!tasks || !milestones || !timeEntries || !expenses || !invoices) return null;
    return <CloseProjectDialog project={project} tasks={tasks} milestones={milestones} timeEntries={timeEntries} expenses={expenses} invoices={invoices} locale={locale} open={open} onOpenChange={onOpenChange} />;
}
