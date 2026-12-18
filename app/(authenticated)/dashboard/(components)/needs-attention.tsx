"use client";

import { billsTime } from "@/lib/helpers/time-entries";
import Link from "next/link";
import { CircleCheckIcon, ClockIcon, FlagIcon, FlagTriangleRightIcon, PaperclipIcon, ReceiptTextIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getOverdueTasks } from "@/lib/dashboard/workload";
import { feeLeftByProject } from "@/lib/dashboard/top-stats";
import { rebilledByInvoice } from "@/lib/helpers/expenses";
import { chaseState, expensesToRebill, milestonesToInvoice } from "@/lib/helpers/attention";
import { invoiceBalance, isOverdue, isPartPaid } from "@/lib/helpers/invoices";
import { daysBetween, todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice, Task } from "@/types";
import { RecordPaymentButton } from "../../invoices/(components)/record-payment-button";
import { AttentionList } from "./attention-list";
import { CollapsibleRow, PaidLabel, withRecentlyPaid, type RecentlyPaid } from "@/components/recently-paid";
import { IconTile, clientName, money, panelClass, rowActionClass, rowLinkClass, MetaLine, shortDate } from "@/components/workroom";

type NeedsAttentionProps = {
    data: DashboardCoreData;
    locale: string;
    recentlyPaid: RecentlyPaid;
    className?: string;
};

const daysOverdue = (dueDate: string, today: string) => {
    const days = Math.abs(daysBetween(dueDate, today));
    return days === 1 ? "1 day overdue" : `${days} days overdue`;
};

/*
 * Phones: icon and text on one line, status and action on the next.
 * From a panel width of 32rem: icon, text, status, action in one line.
 */
const rowClass = "group/row relative -mx-2 grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1.5 rounded-row px-2 py-4 transition-colors duration-150 hover:bg-muted/60 @lg:grid-cols-[40px_minmax(0,1fr)_auto_9.5rem]";
const textClass = "col-span-2 min-w-0 @lg:col-span-1";
const statusClass = "col-start-2 text-body font-semibold @lg:col-start-auto @lg:text-right";
const titleLinkClass = cn(rowLinkClass, "text-title leading-snug font-bold");
const metaClass = "mt-0.5 text-meta font-medium text-muted-foreground";

/** The first thing on the dashboard: what to act on today, each with its next step. */
export function NeedsAttention({ data, locale, recentlyPaid, className }: NeedsAttentionProps) {
    const today = todayISO();
    const invoices = data.invoices as unknown as Invoice[];
    const clientById = new Map(data.clients.map((client) => [client.id, client]));
    const projectById = new Map(data.projects.map((project) => [project.id, project]));
    const projectTitle = (id: string) => projectById.get(id)?.title;
    const hours = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

    const isOverdueToday = (invoice: Invoice) => isOverdue(invoice, today);
    const invoiceRows = withRecentlyPaid(invoices.filter(isOverdueToday), recentlyPaid, isOverdueToday);
    const overdueCount = invoiceRows.filter((row) => row.phase === "open").length;
    const overdueTasks = getOverdueTasks(data.tasks as unknown as Task[], today)
        .sort((a, b) => a.due_date.localeCompare(b.due_date));
    // Only hourly projects bill their time: on a fixed fee, logged hours are effort, not money owed
    const billedByTime = new Set(data.projects.filter(billsTime).map((project) => project.id));
    const unbilledByProject = [...data.unbilledTime.reduce((acc, entry) => {
        if (!entry.project_id || !billedByTime.has(entry.project_id)) return acc;
        const current = acc.get(entry.project_id) ?? { hours: 0, amount: 0 };
        current.hours += Number(entry.hours);
        current.amount += Number(entry.hours) * Number(entry.rate ?? 0);
        acc.set(entry.project_id, current);
        return acc;
    }, new Map<string, { hours: number; amount: number }>())]
        .filter(([, total]) => total.amount > 0)
        .sort((a, b) => b[1].amount - a[1].amount);

    // A completed project whose fee isn't all invoiced (or written off): the money mustn't vanish at closure
    const feeLeft = feeLeftByProject(data.projects, data.invoices, rebilledByInvoice(data.rebilledExpenses));
    const unsettled = data.projects
        .filter((project) => project.status === "completed" && project.billing_type !== "hourly" && feeLeft.has(project.id))
        .map((project) => ({ project, ...feeLeft.get(project.id)! }))
        .sort((a, b) => (a.project.completed_date ?? "").localeCompare(b.project.completed_date ?? ""));

    // A milestone's work is done but its slice of the fee isn't billed yet
    const milestoneRows = milestonesToInvoice(data.milestones, data.invoices, data.projects);
    // Costs the client owes back, waiting for an invoice
    const expenseRows = expensesToRebill(data.unbilledExpenses, data.projects);

    // Only rows with a next step count: revenue risks are long-running, so they would keep the count up for months.
    // Just-paid rows stay visible for a moment but no longer count.
    const count = overdueCount + overdueTasks.length + unbilledByProject.length + unsettled.length + milestoneRows.length + expenseRows.length;
    const rowCount = invoiceRows.length + overdueTasks.length + unbilledByProject.length + unsettled.length + milestoneRows.length + expenseRows.length;

    return (
        <section aria-labelledby="attention-title" className={cn(panelClass, className)}>
            <h2 id="attention-title" className="mb-1 flex items-center gap-2.5 text-heading leading-tight font-bold tracking-[-0.02em]">
                Needs attention
                {count > 0 && (
                    // Lime is reserved for this count: the one number on the page that asks for action
                    <span className="inline-grid h-7 min-w-7 place-items-center rounded-badge bg-wr-lime px-2 text-body font-extrabold text-wr-on-lime tabular-nums">
                        {count}
                        <span className="sr-only"> {count === 1 ? "item" : "items"}</span>
                    </span>
                )}
            </h2>

            {rowCount === 0 ? (
                <p className="flex items-center gap-3.5 py-4">
                    {/* Pops only when this visit's payments are what cleared the list */}
                    <IconTile tone="ok"><CircleCheckIcon className={recentlyPaid.paidIds.size > 0 ? "animate-pop" : undefined} /></IconTile>
                    <span>
                        <span className="block text-title font-bold">You&apos;re all caught up</span>
                        <span className="block text-meta font-medium text-muted-foreground">Nothing overdue or waiting to be billed.</span>
                    </span>
                </p>
            ) : (
                <AttentionList rows={[
                    ...invoiceRows.map(({ invoice, phase }) => {
                        const project = projectTitle(invoice.project_id);
                        // Not chased, or not for a week: the next step is a reminder rather than waiting
                        const chase = chaseState(invoice, today);
                        return (
                            <CollapsibleRow key={invoice.id} phase={phase} className={rowClass}>
                                {phase === "open"
                                    ? <IconTile tone="late"><ReceiptTextIcon /></IconTile>
                                    : <IconTile tone="ok"><CircleCheckIcon /></IconTile>}
                                <div className={textClass}>
                                    <Link href={`/invoices/${invoice.id}`} className={titleLinkClass}>
                                        {money(invoiceBalance(invoice), invoice.currency || "USD", locale)}{isPartPaid(invoice) ? " still owed" : ""} from {clientName(clientById.get(invoice.client_id), "a client")}
                                    </Link>
                                    <MetaLine className={metaClass}>
                                        <span className="shrink-0 tabular-nums">INV-{invoice.code}</span>
                                        {project && <span className="truncate">{project}</span>}
                                        <span className="shrink-0 whitespace-nowrap">
                                            {chase.lastChased ? `Chased ${shortDate(chase.lastChased, locale, today)}` : "Not chased yet"}
                                        </span>
                                    </MetaLine>
                                </div>
                                {phase === "open" ? (
                                    <>
                                        <p className={cn(statusClass, "text-wr-late")}>{daysOverdue(invoice.due_date!, today)}</p>
                                        {chase.due ? (
                                            <Button asChild variant="ghost" className={rowActionClass}>
                                                <Link href={`/invoices/${invoice.id}?chase=1`}>{chase.count > 0 ? "Chase again" : "Send reminder"}</Link>
                                            </Button>
                                        ) : (
                                            <RecordPaymentButton
                                                invoice={invoice}
                                                locale={locale}
                                                onPaid={() => recentlyPaid.markPaid(invoice)}
                                                className={rowActionClass}
                                                variant="ghost"
                                                icon={false}
                                            />
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <p className={cn(statusClass, "text-primary")}>Payment recorded</p>
                                        <PaidLabel />
                                    </>
                                )}
                            </CollapsibleRow>
                        );
                    }),
                    ...overdueTasks.map((task) => (
                        <li key={task.id}><div className={rowClass}>
                            <IconTile tone="muted"><FlagIcon /></IconTile>
                            <div className={textClass}>
                                <Link href={`/projects/${task.project_id}?tab=tasks`} className={titleLinkClass}>{task.title}</Link>
                                <MetaLine className={metaClass}>
                                    <span className="truncate">{projectTitle(task.project_id) ?? "Project"}</span>
                                    {task.priority === "high" && <span className="shrink-0 whitespace-nowrap">High priority</span>}
                                </MetaLine>
                            </div>
                            {/* The row opens the task; a separate "Open task" button would only repeat it */}
                            <p className={cn(statusClass, "text-wr-late")}>{daysOverdue(task.due_date, today)}</p>
                        </div></li>
                    )),
                    ...unsettled.map(({ project, left, currency }) => {
                        const client = project.client_id ? clientById.get(project.client_id) : undefined;
                        return (
                            <li key={`unsettled-${project.id}`}><div className={rowClass}>
                                <IconTile tone="ok"><ReceiptTextIcon /></IconTile>
                                <div className={textClass}>
                                    <Link href={`/projects/${project.id}`} className={titleLinkClass}>
                                        {money(left, currency, locale)} of the fee not invoiced
                                    </Link>
                                    <MetaLine className={metaClass}>
                                        <span className="truncate">{project.title}</span>
                                        {client && <span className="truncate">{clientName(client)}</span>}
                                    </MetaLine>
                                </div>
                                <p className={cn(statusClass, "text-primary")}>
                                    {project.completed_date ? `Completed ${shortDate(project.completed_date, locale, today)}` : "Completed"}
                                </p>
                                <Button asChild variant="ghost" className={rowActionClass}>
                                    <Link href={`/invoices/new?project=${project.id}&final=1`}>Final invoice</Link>
                                </Button>
                            </div></li>
                        );
                    }),
                    ...milestoneRows.map((milestone) => {
                        const project = projectById.get(milestone.project_id);
                        const client = project?.client_id ? clientById.get(project.client_id) : undefined;
                        return (
                            <li key={`milestone-${milestone.id}`}><div className={rowClass}>
                                <IconTile tone="ok"><FlagTriangleRightIcon /></IconTile>
                                <div className={textClass}>
                                    <Link href={`/projects/${milestone.project_id}`} className={titleLinkClass}>
                                        {money(Number(milestone.amount), project?.currency || "USD", locale)} for “{milestone.title}” to invoice
                                    </Link>
                                    <MetaLine className={metaClass}>
                                        <span className="truncate">{project?.title ?? "Project"}</span>
                                        {client && <span className="truncate">{clientName(client)}</span>}
                                    </MetaLine>
                                </div>
                                <p className={cn(statusClass, "text-primary")}>Reached {shortDate(milestone.reached_on!, locale, today)}</p>
                                <Button asChild variant="ghost" className={rowActionClass}>
                                    <Link href={`/invoices/new?project=${milestone.project_id}&milestone=${milestone.id}`}>Invoice it</Link>
                                </Button>
                            </div></li>
                        );
                    }),
                    ...expenseRows.map(([projectId, total]) => {
                        const project = projectById.get(projectId);
                        const client = project?.client_id ? clientById.get(project.client_id) : undefined;
                        return (
                            <li key={`expenses-${projectId}`}><div className={rowClass}>
                                <IconTile tone="ok"><PaperclipIcon /></IconTile>
                                <div className={textClass}>
                                    <Link href={`/projects/${projectId}?tab=expenses`} className={titleLinkClass}>
                                        {money(total.amount, total.currency, locale)} of expenses to rebill
                                    </Link>
                                    <MetaLine className={metaClass}>
                                        <span className="truncate">{project?.title ?? "Project"}</span>
                                        {client && <span className="truncate">{clientName(client)}</span>}
                                    </MetaLine>
                                </div>
                                <p className={cn(statusClass, "text-primary")}>{total.count} {total.count === 1 ? "expense" : "expenses"}</p>
                                <Button asChild variant="ghost" className={rowActionClass}>
                                    <Link href={`/invoices/new?project=${projectId}&expenses=unbilled`}>Invoice them</Link>
                                </Button>
                            </div></li>
                        );
                    }),
                    ...unbilledByProject.map(([projectId, total]) => {
                        const project = projectById.get(projectId);
                        const client = project?.client_id ? clientById.get(project.client_id) : undefined;
                        return (
                            <li key={`unbilled-${projectId}`}><div className={rowClass}>
                                <IconTile tone="ok"><ClockIcon /></IconTile>
                                <div className={textClass}>
                                    <Link href={`/projects/${projectId}?tab=time`} className={titleLinkClass}>
                                        {money(total.amount, project?.currency || "USD", locale)} in unbilled time
                                    </Link>
                                    <MetaLine className={metaClass}>
                                        <span className="truncate">{project?.title ?? "Project"}</span>
                                        {client && <span className="truncate">{clientName(client)}</span>}
                                    </MetaLine>
                                </div>
                                <p className={cn(statusClass, "text-primary")}>{hours.format(total.hours)} h logged</p>
                                <Button asChild variant="ghost" className={rowActionClass}>
                                    <Link href={`/invoices/new?project=${projectId}&time=unbilled`}>Invoice time</Link>
                                </Button>
                            </div></li>
                        );
                    }),
                ]} />
            )}

        </section>
    );
}
