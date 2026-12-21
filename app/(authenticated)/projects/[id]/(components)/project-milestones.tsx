"use client";

import { useRetained } from "@/hooks/use-retained";
import { useState } from "react";
import Link from "next/link";
import { CheckIcon, EllipsisIcon, FileUpIcon, PencilIcon, PlusIcon, TrashIcon, Undo2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/empty-state";
import { StatusLabel } from "@/components/status-label";
import { MetaLine, money, panelClass, SectionTitle, shortDate } from "@/components/workroom";
import { useServerAction } from "@/hooks/use-server-action";
import { deleteMilestone, setMilestoneReached } from "@/lib/actions/milestones";
import { feeSchedule, MILESTONE_STATE_LABEL, milestoneInvoice, milestoneState, sortMilestones, type MilestoneState } from "@/lib/helpers/milestones";
import { todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice, Milestone, Project, Task } from "@/types";
import { MilestoneForm } from "./milestone-form";
import { invoiceRef } from "@/lib/helpers/invoices";

const STATE_TONE: Record<MilestoneState, "going" | "late" | "neutral" | "quiet"> = {
    overdue: "late",
    due_soon: "neutral",
    upcoming: "quiet",
    reached: "going",
    invoiced: "neutral",
    // Paid is where a milestone ends up: it reads as done, not faded
    paid: "going",
};

/** Fixed columns from @xl so state, amount and actions line up down the list, foot row included. */
const rowGrid = "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 border-t py-3.5 @xl:grid-cols-[minmax(0,1fr)_6.5rem_7.5rem_12rem]";

const actionClass = "h-11 rounded-control px-3 text-body font-semibold text-primary hover:bg-wr-soft hover:text-primary @4xl/page:h-10";

/**
 * The project's milestones in date order: each one's state, its tasks, and (on a fixed fee) its
 * part of the fee, with what's left of the fee to place at the foot. The next step sits on the row:
 * mark it reached, invoice it once reached, or open its invoice. Invoicing early stays in the menu.
 */
export function ProjectMilestones({ project, milestones, tasks, invoices, locale, quietEmpty = false }: {
    /** Nothing planned on the project yet: a one-line prompt instead of an illustrated empty panel. */
    quietEmpty?: boolean;
    project: Project;
    milestones: Milestone[];
    tasks: Task[];
    invoices: Invoice[];
    locale: string;
}) {
    const today = todayISO();
    const currency = project.currency || "USD";
    const billsFee = project.billing_type !== "hourly";
    const fee = Number(project.value) || 0;
    const { unscheduled } = feeSchedule(fee, milestones);
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<Milestone | null>(null);
    const [removing, setRemoving] = useState<Milestone | null>(null);
    // What each dialog shows, kept while it animates closed: "new" or the milestone being edited
    const formTarget = useRetained<Milestone | "new">(adding ? "new" : editing);
    const shownRemoving = useRetained(removing);
    const [error, setError] = useState<string | null>(null);
    const [runSetReached] = useServerAction(setMilestoneReached);
    const [runDelete, isDeleting] = useServerAction(deleteMilestone);
    const m = (amount: number) => money(amount, currency, locale);

    async function markReached(milestone: Milestone, reached: boolean) {
        setError(null);
        const result = await runSetReached(milestone.id, project.id, reached ? today : null);
        if (result.error) setError(result.error);
    }

    async function remove() {
        if (!removing) return;
        setError(null);
        const formData = new FormData();
        formData.set("id", removing.id);
        formData.set("project_id", project.id);
        const result = await runDelete(formData);
        if (result.error) setError(result.error);
        else setRemoving(null);
    }

    const ownAmount = formTarget && formTarget !== "new" ? Number(formTarget.amount) || 0 : 0;

    return (
        <section aria-labelledby="milestones-title" className={panelClass}>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
                <SectionTitle id="milestones-title">Milestones</SectionTitle>
                {milestones.length > 0 && (
                    <div className="flex w-full gap-2 *:flex-1 @md:w-auto @md:*:flex-none">
                        <Button variant="outline" className="h-11 rounded-control px-3 text-body font-semibold @4xl/page:h-10" onClick={() => setAdding(true)}>
                            <PlusIcon aria-hidden />Add milestone
                        </Button>
                    </div>
                )}
            </div>
            {error && !removing && <p className="mt-2 text-meta text-destructive" role="alert">{error}</p>}

            {milestones.length === 0 && (project.status === "completed" || quietEmpty) ? (
                // A finished (or not yet planned) project gets one quiet line, the way in still there
                <p className="mt-2 mb-3 max-w-prose text-body font-medium text-muted-foreground">
                    {/* Finished work isn't asking to be planned: the fact, no invitation. Reopening the project brings Add one back */}
                    {project.status === "completed" ? "No milestones were set." : billsFee ? "No milestones yet. Each one can bill its part of the fee." : "No milestones yet."}
                    {project.status !== "completed" && (
                        <>
                            {" "}
                            <button type="button" onClick={() => setAdding(true)} className="font-semibold text-primary underline-offset-4 hover:underline">Add one</button>
                        </>
                    )}
                </p>
            ) : milestones.length === 0 ? (
                <EmptyState
                    size="compact"
                    art="deadlines"
                    title="No milestones yet"
                    action={
                        <Button variant="outline" className="h-10 rounded-control px-3 text-body font-semibold" onClick={() => setAdding(true)}>
                            <PlusIcon aria-hidden />Add milestone
                        </Button>
                    }
                >
                    {billsFee
                        ? "Mark the checkpoints the work leads up to, and the part of the fee each one bills."
                        : "Mark the checkpoints the work leads up to, like a sign-off or a launch."}
                </EmptyState>
            ) : (
                <ul className="mt-1">
                    {sortMilestones(milestones).map((milestone) => {
                        const invoice = milestoneInvoice(milestone.id, invoices);
                        const state = milestoneState(milestone, invoice, today);
                        const own = tasks.filter((task) => task.milestone_id === milestone.id);
                        const done = own.filter((task) => task.status === "done").length;
                        const amount = Number(milestone.amount) || 0;
                        const canInvoice = billsFee && amount > 0 && !invoice;
                        const settled = state === "invoiced" || state === "paid";
                        const invoiceHref = `/invoices/new?project=${project.id}&milestone=${milestone.id}`;
                        return (
                            <li key={milestone.id} className={cn(rowGrid, "items-center gap-y-1.5 first:border-t-0")}>
                                <div className="min-w-0">
                                    <p className="truncate text-title font-bold">{milestone.title}</p>
                                    <MetaLine className="text-meta font-medium text-muted-foreground">
                                        <span className={cn("shrink-0 whitespace-nowrap", state === "overdue" && "text-wr-late")}>
                                            {/* Once reached, the day it was reached, even after it's invoiced; before that, when it's due */}
                                            {milestone.reached_on
                                                ? `Reached ${shortDate(milestone.reached_on, locale, today)}`
                                                : milestone.due_date
                                                  ? `Due ${shortDate(milestone.due_date, locale, today)}`
                                                  : "No date"}
                                        </span>
                                        {own.length > 0 && <span className="shrink-0 whitespace-nowrap tabular-nums">{done} of {own.length} {own.length === 1 ? "task" : "tasks"} done</span>}
                                    </MetaLine>
                                </div>
                                <StatusLabel label={MILESTONE_STATE_LABEL[state]} tone={STATE_TONE[state]} className="hidden text-body @xl:inline" />
                                <span className={cn("text-right text-title font-bold tabular-nums whitespace-nowrap", !amount && "text-muted-foreground font-medium text-body")}>
                                    {billsFee ? (amount ? m(amount) : "No amount") : null}
                                </span>
                                <div className="col-span-2 flex items-center gap-1 @xl:col-span-1 @xl:justify-end">
                                    {/* Narrow cards: status leads on the left, action + overflow sit on the right */}
                                    <StatusLabel label={MILESTONE_STATE_LABEL[state]} tone={STATE_TONE[state]} className="mr-auto @xl:hidden" />
                                    {invoice ? (
                                        <Button asChild variant="ghost" className={actionClass}>
                                            <Link href={`/invoices/${invoice.id}`}>{invoiceRef(invoice.code)}</Link>
                                        </Button>
                                    ) : canInvoice && state === "reached" ? (
                                        <Button asChild variant="ghost" className={actionClass}>
                                            {/* The name starts with the visible label (WCAG 2.5.3), then says which milestone */}
                                            <Link href={invoiceHref}><FileUpIcon aria-hidden />Invoice<span className="sr-only">for {milestone.title}</span></Link>
                                        </Button>
                                    ) : !milestone.reached_on ? (
                                        <Button variant="ghost" className={actionClass} onClick={() => markReached(milestone, true)}>
                                            <CheckIcon aria-hidden />Mark reached<span className="sr-only">({milestone.title})</span>
                                        </Button>
                                    ) : null}
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="-mr-2 size-11 rounded-control text-muted-foreground @xl:mr-0 @4xl/page:size-10" aria-label={`More for ${milestone.title}`}>
                                                <EllipsisIcon aria-hidden />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onSelect={() => setEditing(milestone)}><PencilIcon aria-hidden />Edit</DropdownMenuItem>
                                            {canInvoice && state !== "reached" && (
                                                <DropdownMenuItem asChild><Link href={invoiceHref}><FileUpIcon aria-hidden />Invoice it now</Link></DropdownMenuItem>
                                            )}
                                            {!settled && milestone.reached_on && (
                                                <DropdownMenuItem onSelect={() => markReached(milestone, false)}><Undo2Icon aria-hidden />Mark not reached</DropdownMenuItem>
                                            )}
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem variant="destructive" disabled={!!invoice} onSelect={() => setRemoving(milestone)}>
                                                <TrashIcon aria-hidden />{invoice ? "Billed, so it stays" : "Remove"}
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </li>
                        );
                    })}
                    {billsFee && fee > 0 && unscheduled !== 0 && (
                        <li className={cn(rowGrid, "items-baseline")}>
                            <p className="text-body font-semibold text-muted-foreground @xl:col-span-2">
                                {unscheduled > 0 ? "Not on a milestone" : "Milestones over the fee by"}
                            </p>
                            <span className="text-right text-title font-bold tabular-nums whitespace-nowrap text-muted-foreground">{m(Math.abs(unscheduled))}</span>
                        </li>
                    )}
                </ul>
            )}

            <Dialog open={adding || !!editing} onOpenChange={(open) => { if (!open) { setAdding(false); setEditing(null); } }}>
                <DialogContent>
                    {formTarget && (
                        <MilestoneForm
                            key={formTarget === "new" ? "new" : formTarget.id}
                            projectId={project.id}
                            milestone={formTarget === "new" ? undefined : formTarget}
                            billsFee={billsFee}
                            unscheduled={unscheduled + ownAmount}
                            currency={currency}
                            locale={locale}
                            onDone={() => { setAdding(false); setEditing(null); }}
                        />
                    )}
                </DialogContent>
            </Dialog>

            <AlertDialog open={!!removing} onOpenChange={(open) => { if (!open) { setRemoving(null); setError(null); } }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove “{shownRemoving?.title}”?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Its tasks stay on the project, without a milestone.
                            {billsFee && Number(shownRemoving?.amount) > 0 ? ` Its ${m(Number(shownRemoving?.amount))} goes back to the unscheduled fee.` : ""}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {error && <p className="text-body text-destructive" role="alert">{error}</p>}
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Keep it</AlertDialogCancel>
                        <Button variant="destructive" onClick={remove} disabled={isDeleting} pending={isDeleting}>
                            {isDeleting ? "Removing…" : "Remove milestone"}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}
