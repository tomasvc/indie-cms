"use client";

import { DialogExit } from "@/components/dialog-exit";
import { defaultTimeRate } from "@/lib/helpers/time-entries";
import { ProjectStatusBadge } from "@/components/project-status-badge";

import { use, useState } from "react";
import Link from "next/link";
import { notFound, usePathname, useRouter } from "next/navigation";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import { CheckIcon, ChevronDownIcon, CircleCheckIcon, PencilIcon } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LogTimeButton } from "@/components/log-time-button";
import { clientName, headerActionClass, PageHeader, MetaLine, money } from "@/components/workroom";
import { ProjectMark } from "@/components/project-mark";
import { SegmentCount } from "@/components/segmented";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/utils";
import { handleArchiveProject, handleDeleteProject, updateProjectStatus } from "@/lib/actions/projects";
import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import { projectsQuery } from "@/lib/queries/projects";
import { clientsQuery } from "@/lib/queries/clients";
import { invoicesQuery } from "@/lib/queries/invoices";
import { projectTasksQuery } from "@/lib/queries/tasks";
import { projectTimeEntriesQuery } from "@/lib/queries/time-entries";
import { profileQuery } from "@/lib/queries/account";
import { projectMilestonesQuery } from "@/lib/queries/milestones";
import { projectEventsQuery } from "@/lib/queries/events";
import { projectExpensesQuery } from "@/lib/queries/expenses";
import { projectNotesQuery } from "@/lib/queries/notes";
import type { ProjectStatus } from "@/types";
import { ProjectOverview } from "./project-overview";
import { ProjectTasks } from "./project-tasks";
import { ProjectTime } from "./project-time";
import { ProjectExpenses } from "./project-expenses";
import { ProjectInvoices } from "./project-invoices";
import { nextInvoice } from "./next-invoice";
import { todayISO } from "@/lib/money";
import { DeleteProjectButton } from "./delete-project-button";
import { ProjectDetailFallback } from "./project-detail-fallback";
import { CloseProjectDialog, closingState } from "./close-project-dialog";

const TABS = ["overview", "tasks", "time", "expenses", "invoices"] as const;
type ProjectTab = (typeof TABS)[number];
const QUICK_STATUSES: ProjectStatus[] = ["draft", "proposal", "active", "review", "on_hold"];

export function ProjectDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; closing?: string; add?: string }> }) {
    const { id } = use(params);
    const { tab, closing, add } = use(searchParams);
    const router = useRouter();
    const pathname = usePathname();
    // ?closing=1 arrives from Edit project when the project was just completed there
    const [closingOpen, setClosingOpen] = useState(false);
    const [closingSeen, setClosingSeen] = useState(false);
    const [runUpdateStatus, isUpdatingStatus] = useServerAction(updateProjectStatus);
    // ?tab= lets other screens (e.g. an overdue task row on the dashboard) land on the right tab
    const initialTab: ProjectTab = TABS.includes(tab as ProjectTab) ? (tab as ProjectTab) : "overview";
    // The open tab, so the header's Log time is the main action only where logging time is the tab's job;
    // a new ?tab= from the address starts over from it
    const [tabState, setTabState] = useState<{ from: ProjectTab; value: ProjectTab }>({ from: initialTab, value: initialTab });
    const activeTab = tabState.from === initialTab ? tabState.value : initialTab;
    const { data: project, isFetching } = useQuery({ ...projectsQuery, select: (projects) => projects.find((p) => p.id === id) ?? null });
    const { data: clients } = useQuery(clientsQuery);
    const { data: tasks } = useQuery(projectTasksQuery(id));
    const { data: timeEntries } = useQuery(projectTimeEntriesQuery(id));
    const { data: invoices } = useQuery({ ...invoicesQuery, select: (all) => all.filter((invoice) => invoice.project_id === id) });
    const { data: profile } = useQuery(profileQuery);
    const { data: milestones } = useQuery(projectMilestonesQuery(id));
    const { data: events } = useQuery(projectEventsQuery(id));
    const { data: expenses } = useQuery(projectExpensesQuery(id));
    const { data: notes } = useQuery(projectNotesQuery(id));
    const isMutating = useIsMutating() > 0;

    // A project created moments ago isn't in the cached list until the refetch lands, and one being
    // deleted disappears before the redirect does
    if (!project && (isFetching || isMutating)) return <ProjectDetailFallback />;
    if (!clients || !tasks || !timeEntries || !invoices || !milestones || !events || !expenses || !notes || profile === undefined) return <ProjectDetailFallback />;
    if (!project) notFound();

    const client = project.client_id ? clients.find((c) => c.id === project.client_id) ?? null : null;
    const locale = profile?.language || "en";
    const rateDefaults = { currency: profile?.currency, hourly_rate: profile?.hourly_rate };
    const status = project.status as ProjectStatus;
    const invoiceCodes = Object.fromEntries(invoices.map((invoice) => [invoice.id, invoice.code]));

    // Arriving just completed, the checklist opens by itself when something is still open
    const open = closingState(project, tasks, timeEntries, invoices, milestones, expenses);
    const somethingOpen = open.feeLeft > 0 || open.unbilledTime > 0 || open.unpaid.length > 0 || open.openTasks > 0 || open.openMilestones > 0 || open.expensesToRebill > 0;
    const showClosing = closingOpen || (closing === "1" && !closingSeen && status === "completed" && somethingOpen);

    // A completed project with money still open asks to be closed out, and says how much
    const closeOutDetail = open.feeLeft > 0
        ? `${money(open.feeLeft, project.currency || "USD", locale)} to invoice`
        : open.unbilledTime > 0
            ? `${money(open.unbilledTime, project.currency || "USD", locale)} of time`
            : null;
    // Counts from @xl: on a phone the five labels alone fill the row, so every tab stays on screen
    const tabCount = (n: number) => n > 0 && <span className="@max-xl/page:hidden"><SegmentCount>{n}</SegmentCount></span>;

    function setClosing(next: boolean) {
        setClosingOpen(next);
        if (next) return;
        setClosingSeen(true);
        // Closing the checklist drops ?closing=1, so a reload doesn't bring it back
        if (closing === "1") router.replace(tab ? `${pathname}?tab=${tab}` : pathname, { scroll: false });
    }

    return (
        <div className="flex flex-col gap-5 animate-fadein @4xl/page:gap-6">
            <PageHeader
                leading={<ProjectMark title={project.title} color={project.color} className="size-11 rounded-control text-title @xl/page:size-14 @xl/page:rounded-card @xl/page:text-lead" />}
                title={project.title}
                description={
                    <MetaLine className="flex-wrap items-center gap-y-1">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    disabled={isUpdatingStatus}
                                    aria-label={`Project status: ${PROJECT_STATUS_LABEL[status] ?? status}. Change status`}
                                    className="inline-flex items-center gap-1 rounded-sm transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
                                >
                                    <ProjectStatusBadge status={project.status} className="font-bold" />
                                    <ChevronDownIcon className="size-3.5 text-muted-foreground" aria-hidden />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="start" className="min-w-40">
                                {QUICK_STATUSES.map((option) => (
                                    <DropdownMenuItem
                                        key={option}
                                        disabled={option === status}
                                        onSelect={() => runUpdateStatus(id, option)}
                                    >
                                        <ProjectStatusBadge status={option} className="font-semibold" />
                                        {option === status && <CheckIcon className="ml-auto size-4" aria-hidden />}
                                    </DropdownMenuItem>
                                ))}
                                {status !== "archived" && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onSelect={() => setClosing(true)}>
                                            <ProjectStatusBadge status="completed" className="font-semibold" />
                                            {status === "completed" && <CheckIcon className="ml-auto size-4" aria-hidden />}
                                        </DropdownMenuItem>
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                        {client ? (
                            <Link href={`/clients/${client.id}`} className="underline-offset-4 hover:text-foreground hover:underline">{clientName(client)}</Link>
                        ) : (
                            <span>No client</span>
                        )}
                        {project.category && <span>{project.category}</span>}
                    </MetaLine>
                }
                actions={
                    <>
                        <Button variant="outline" asChild className={cn(headerActionClass, "hidden @xl/page:inline-flex")}>
                            <Link href={`/projects/${id}/edit`}><PencilIcon aria-hidden />Edit</Link>
                        </Button>
                        {status === "completed" && somethingOpen && (
                            // Filled on Overview only: on the other tabs the tab's own action leads, as Log time does
                            <Button variant={activeTab === "overview" ? "default" : "outline"} className={headerActionClass} onClick={() => setClosing(true)}>
                                <CircleCheckIcon aria-hidden />
                                {closeOutDetail ? (
                                    <MetaLine className="text-inherit">
                                        <span>Close out</span>
                                        <span className="tabular-nums">{closeOutDetail}</span>
                                    </MetaLine>
                                ) : (
                                    "Close out"
                                )}
                            </Button>
                        )}
                        {status !== "archived" && status !== "completed" && (
                            <LogTimeButton
                                variant={activeTab === "overview" || activeTab === "time" ? "default" : "outline"}
                                className={headerActionClass}
                                projects={[project]}
                                rateDefaults={rateDefaults}
                                locale={locale}
                            />
                        )}
                        <div className="flex-none!">
                            <DeleteProjectButton
                                id={id}
                                title={project.title}
                                canDelete={invoices.length === 0 && timeEntries.length === 0 && expenses.length === 0}
                                isArchived={project.status === "archived"}
                                deleteProject={handleDeleteProject}
                                archiveProject={handleArchiveProject}
                                editHref={`/projects/${id}/edit`}
                                complete={
                                    status === "archived"
                                        ? undefined
                                        : { label: status === "completed" ? "Closing checklist" : "Complete project…", onSelect: () => setClosing(true) }
                                }
                            />
                        </div>
                    </>
                }
            />
            <Tabs
                key={initialTab}
                defaultValue={initialTab}
                // The open tab is kept in the address (replaced, not pushed), so a refresh or a shared link lands on it
                onValueChange={(value) => {
                    setTabState({ from: initialTab, value: value as ProjectTab });
                    window.history.replaceState(null, "", value === "overview" ? pathname : `${pathname}?tab=${value}`);
                }}
                className="flex flex-col gap-4 @4xl/page:gap-5"
            >
                {/* On phones the five tabs share the width (12px gaps at least), so Invoices is never off-screen;
                    sideways scrolling is only the fallback for the narrowest screens */}
                {/* Triggers 44px tall on phones (the underline stays at the foot); slimmer from @xl */}
                <TabsList variant="line" className="w-full overflow-x-auto [scrollbar-width:none] data-[variant=line]:justify-between data-[variant=line]:gap-3 @max-xl/page:[&>[data-slot=tabs-trigger]]:min-h-11 @max-xl/page:[&>[data-slot=tabs-trigger]]:min-w-11 @xl/page:data-[variant=line]:justify-start @xl/page:data-[variant=line]:gap-8">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="tasks">Tasks{tabCount(tasks.length)}</TabsTrigger>
                    <TabsTrigger value="time">Time{tabCount(timeEntries.length)}</TabsTrigger>
                    <TabsTrigger value="expenses">Expenses{tabCount(expenses.length)}</TabsTrigger>
                    <TabsTrigger value="invoices">Invoices{tabCount(invoices.length)}</TabsTrigger>
                </TabsList>
                <TabsContent value="overview">
                    <ProjectOverview project={project} client={client} tasks={tasks} timeEntries={timeEntries} expenses={expenses} invoices={invoices} milestones={milestones} events={events} notes={notes} locale={locale} />
                </TabsContent>
                <TabsContent value="tasks">
                    <ProjectTasks
                        projectId={id}
                        tasks={tasks}
                        milestones={milestones}
                        invoices={invoices}
                        locale={locale}
                        startAdding={initialTab === "tasks" && add === "task"}
                        // Drops ?add=task once the form closes, so a reload doesn't open it again
                        onAddClosed={() => add && router.replace(`${pathname}?tab=tasks`, { scroll: false })}
                    />
                </TabsContent>
                <TabsContent value="time">
                    <ProjectTime
                        projectId={id}
                        timeEntries={timeEntries}
                        tasks={tasks}
                        currency={project.currency}
                        billingType={project.billing_type}
                        locale={locale}
                        defaultHourlyRate={defaultTimeRate(project, rateDefaults)}
                        invoiceCodes={invoiceCodes}
                        showLogTime={status === "completed" || status === "archived"}
                    />
                </TabsContent>
                <TabsContent value="expenses">
                    <ProjectExpenses projectId={id} expenses={expenses} currency={project.currency} locale={locale} invoiceCodes={invoiceCodes} />
                </TabsContent>
                <TabsContent value="invoices">
                    <ProjectInvoices projectId={id} invoices={invoices} expenses={expenses} currency={project.currency || "USD"} locale={locale} next={nextInvoice(project, milestones, invoices, timeEntries, todayISO())} />
                </TabsContent>
            </Tabs>
            <DialogExit value={showClosing}>
                {(_, open) => (
                <CloseProjectDialog
                    project={project}
                    tasks={tasks}
                    milestones={milestones}
                    timeEntries={timeEntries}
                    expenses={expenses}
                    invoices={invoices}
                    locale={locale}
                    alreadyCompleted={status === "completed"}
                    open={open}
                    onOpenChange={setClosing}
                />
                )}
            </DialogExit>
        </div>
    )
}

