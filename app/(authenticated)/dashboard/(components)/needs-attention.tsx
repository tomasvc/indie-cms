"use client";

import Link from "next/link";
import { AlertTriangleIcon, CircleCheckIcon, ClockIcon, FlagIcon, ReceiptTextIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getClientRevenueBreakdown } from "@/lib/dashboard/financials";
import { getOverdueTasks } from "@/lib/dashboard/workload";
import { isOverdue } from "@/lib/helpers/invoices";
import { daysBetween, todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice, Task } from "@/types";
import { RecordPaymentButton } from "../../invoices/(components)/record-payment-button";
import { RevenueWarningText } from "./revenue-warning-text";
import { AttentionList } from "./attention-list";
import { CollapsibleRow, PaidLabel, withRecentlyPaid, type RecentlyPaid } from "./recently-paid";
import { IconTile, clientName, money, panelClass, rowActionClass } from "./workroom";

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
const rowClass = "grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-3 py-4 @lg:grid-cols-[40px_minmax(0,1fr)_auto_9.5rem]";
const textClass = "col-span-2 min-w-0 @lg:col-span-1";
const statusClass = "col-span-2 col-start-1 text-[14px] font-semibold @lg:col-span-1 @lg:col-start-auto @lg:text-right";
const titleClass = "truncate text-[16px] leading-snug font-bold";
const subClass = "mt-0.5 truncate text-[13px] font-medium text-muted-foreground";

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
    const { warnings } = getClientRevenueBreakdown(data.clients, invoices);
    const unbilledByProject = [...data.unbilledTime.reduce((acc, entry) => {
        if (!entry.project_id) return acc;
        const current = acc.get(entry.project_id) ?? { hours: 0, amount: 0 };
        current.hours += Number(entry.hours);
        current.amount += Number(entry.hours) * Number(entry.rate ?? 0);
        acc.set(entry.project_id, current);
        return acc;
    }, new Map<string, { hours: number; amount: number }>())]
        .filter(([, total]) => total.amount > 0)
        .sort((a, b) => b[1].amount - a[1].amount);

    // Only rows with a next step count: revenue risks are long-running, so they would keep the count up for months.
    // Just-paid rows stay visible for a moment but no longer count.
    const count = overdueCount + overdueTasks.length + unbilledByProject.length;
    const rowCount = invoiceRows.length + overdueTasks.length + unbilledByProject.length;

    return (
        <section aria-labelledby="attention-title" className={cn(panelClass, className)}>
            <h2 id="attention-title" className="mb-1 flex items-center gap-2.5 text-[20px] leading-tight font-bold tracking-[-0.02em] @2xl/dash:text-[22px]">
                Needs attention
                {count > 0 && (
                    // Lime is reserved for this count: the one number on the page that asks for action
                    <span className="inline-grid h-7 min-w-7 place-items-center rounded-[10px] bg-wr-lime px-2 text-[14px] font-extrabold text-[#112e28] tabular-nums">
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
                        <span className="block text-[16px] font-bold">You&apos;re all caught up</span>
                        <span className="block text-[13px] font-medium text-muted-foreground">Nothing overdue or waiting to be billed.</span>
                    </span>
                </p>
            ) : (
                <AttentionList rows={[
                    ...invoiceRows.map(({ invoice, phase }) => {
                        const project = projectTitle(invoice.project_id);
                        return (
                            <CollapsibleRow key={invoice.id} phase={phase} className={rowClass}>
                                {phase === "open"
                                    ? <IconTile tone="late"><ReceiptTextIcon /></IconTile>
                                    : <IconTile tone="ok"><CircleCheckIcon /></IconTile>}
                                <div className={textClass}>
                                    <p className={titleClass}>
                                        {money(Number(invoice.total), invoice.currency || "USD", locale)} from {clientName(clientById.get(invoice.client_id), "a client")}
                                    </p>
                                    <p className={subClass}>
                                        <span className="font-mono text-[12px]">INV-{invoice.code}</span>
                                        {project ? ` · ${project}` : ""}
                                    </p>
                                </div>
                                {phase === "open" ? (
                                    <>
                                        <p className={cn(statusClass, "text-wr-late")}>{daysOverdue(invoice.due_date!, today)}</p>
                                        <RecordPaymentButton
                                            invoice={invoice}
                                            onPaid={() => recentlyPaid.markPaid(invoice)}
                                            className={rowActionClass}
                                            icon={false}
                                        />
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
                        <li key={task.id} className={rowClass}>
                            <IconTile tone="muted"><FlagIcon /></IconTile>
                            <div className={textClass}>
                                <p className={titleClass}>{task.title}</p>
                                <p className={subClass}>
                                    {projectTitle(task.project_id) ?? "Project"}
                                    {task.priority === "high" ? " · High priority" : ""}
                                </p>
                            </div>
                            <p className={cn(statusClass, "text-wr-late")}>{daysOverdue(task.due_date, today)}</p>
                            <Button asChild variant="outline" className={rowActionClass}>
                                <Link href={`/projects/${task.project_id}?tab=tasks`}>Open task</Link>
                            </Button>
                        </li>
                    )),
                    ...unbilledByProject.map(([projectId, total]) => {
                        const project = projectById.get(projectId);
                        const client = project?.client_id ? clientById.get(project.client_id) : undefined;
                        return (
                            <li key={`unbilled-${projectId}`} className={rowClass}>
                                <IconTile tone="ok"><ClockIcon /></IconTile>
                                <div className={textClass}>
                                    <p className={titleClass}>
                                        {money(total.amount, project?.currency || "USD", locale)} in unbilled time
                                    </p>
                                    <p className={subClass}>
                                        {project?.title ?? "Project"}
                                        {client ? ` · ${clientName(client)}` : ""}
                                    </p>
                                </div>
                                <p className={cn(statusClass, "text-primary")}>{hours.format(total.hours)} h logged</p>
                                <Button asChild variant="outline" className={rowActionClass}>
                                    <Link href={`/invoices/new?project=${projectId}&time=unbilled`}>Invoice time</Link>
                                </Button>
                            </li>
                        );
                    }),
                ]} />
            )}

            {warnings.length > 0 && (
                <ul className="mb-2 border-t pt-3">
                    {warnings.map((warning, index) => (
                        <li key={`warning-${index}`} className="flex items-start gap-2.5 py-1.5 text-[13px] font-medium text-muted-foreground [&_strong]:font-semibold [&_strong]:text-foreground">
                            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                            <span><RevenueWarningText warning={warning} /></span>
                        </li>
                    ))}
                    <li className="py-1.5 pl-[26px] text-[13px] font-medium text-muted-foreground">
                        {warnings.length === 1 ? "Revenue risk" : "Revenue risks"}, from all-time paid invoices.
                    </li>
                </ul>
            )}
        </section>
    );
}
