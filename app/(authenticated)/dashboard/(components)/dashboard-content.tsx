"use client";

import { useState } from "react";
import { withViewTransition } from "@/lib/motion";
import Link from "next/link";
import { redirect } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ClockIcon, EllipsisIcon, FolderPlusIcon, PlusIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { dashboardQuery, dashboardVisitQuery } from "@/lib/queries/dashboard";
import { profileQuery } from "@/lib/queries/account";
import { cn } from "@/lib/utils";
import { CreateProjectDialog } from "../../projects/(components)/create-project-dialog";
import { NeedsAttention } from "./needs-attention";
import { Statement } from "./statement";
import { ClientInsights } from "./client-insights";
import { ActiveProjects } from "./active-projects";
import { UnpaidInvoices } from "./unpaid-invoices";
import { UpcomingDeadlines } from "./upcoming-deadlines";
import { RecentActivity } from "./recent-activity";
import { SinceLastVisit } from "./since-last-visit";
import { LogTimeButton } from "@/components/log-time-button";
import { DashboardFallback } from "./dashboard-fallback";
import { useRecentlyPaid } from "@/components/recently-paid";
import { headerActionClass, pageTitleClass, panelClass } from "@/components/workroom";

const INSIGHTS_ID = "client-insights";

/*
 * Desktop: attention beside the statement, the insights band across both when open,
 * then projects and invoices in one panel beside deadlines and activity on the paper.
 * Phones: one column ordered statement, insights, attention, projects, deadlines, invoices, activity;
 * the two wrappers dissolve (display: contents) so their sections can take those places.
 */
const gridClass = "flex flex-col gap-4 @4xl/page:grid @4xl/page:grid-cols-[minmax(0,728fr)_minmax(19rem,396fr)] @4xl/page:items-start @4xl/page:gap-5";
// Closed: each column wrapper is a subgrid spanning both rows, so attention and the statement share
// the first row and end level, while below them each column still stacks at its own height.
const areasClosed = "@4xl/page:[grid-template-areas:'attention_statement'_'work_side']";
// Open: the band needs rows, so the column wrappers dissolve and their sections take named areas.
const areasOpen = "@4xl/page:[grid-template-areas:'attention_statement'_'insights_insights'_'work_side']";
const columnClosed = "contents @4xl/page:grid @4xl/page:min-w-0 @4xl/page:grid-cols-subgrid @4xl/page:grid-rows-subgrid @4xl/page:self-stretch";

/** On phones each of these is its own panel; on desktop they share the work panel. */
const workSectionClass = cn(panelClass, "py-2.5 @4xl/page:rounded-none @4xl/page:bg-transparent @4xl/page:p-0");
const sideSectionClass = "px-[18px] @4xl/page:px-2";

export function DashboardContent() {
    const { data: profile } = useQuery(profileQuery);
    const { data: coreData } = useQuery(dashboardQuery);
    const { data: previousVisit } = useQuery(dashboardVisitQuery);
    // Shared by both invoice lists, so paying from one shows "Paid" in the other too
    const recentlyPaid = useRecentlyPaid();
    const [insightsOpen, setInsightsOpen] = useState(false);
    const [logTimeOpen, setLogTimeOpen] = useState(false);
    const [newProjectOpen, setNewProjectOpen] = useState(false);

    if (profile === null) redirect("/settings");
    if (!profile || !coreData || previousVisit === undefined) return <DashboardFallback />;

    const locale = profile.language || "en";
    const currency = profile.currency || "USD";
    const now = new Date();
    const longDate = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(now);
    const shortDate = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(now);
    // Pre-select the project time was last logged on: consecutive sessions usually go to the same one.
    const lastLoggedProjectId = coreData.unbilledTime.reduce<{ projectId: string | null; date: string }>(
        (latest, entry) => entry.project_id && entry.entry_date && entry.entry_date > latest.date
            ? { projectId: entry.project_id, date: entry.entry_date }
            : latest,
        { projectId: null, date: "" }
    ).projectId;
    const loggableProjects = coreData.projects
        .filter((project) => project.status === "active" || project.status === "review")
        .map((project) => ({ id: project.id, title: project.title, currency: project.currency, hourly_rate: project.hourly_rate, billing_type: project.billing_type }));

    return (
        <div className="flex w-full flex-1 flex-col gap-5 pb-6 @4xl/page:gap-6">
            <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 @4xl/page:pt-1">
                <div className="min-w-0 flex-1 basis-80">
                    {/* The date sits where every other page keeps its description line */}
                    <h1 className={pageTitleClass}>Dashboard</h1>
                    <p className="mt-1.5 text-title font-medium text-muted-foreground">
                        <time dateTime={now.toISOString().slice(0, 10)}>
                            <span className="@xl/page:hidden">{shortDate}</span>
                            <span className="hidden @xl/page:inline">{longDate}</span>
                        </time>
                    </p>
                    <SinceLastVisit data={coreData} previousVisit={previousVisit} locale={locale} currency={currency} />
                </div>
                <div className="flex w-full gap-2 @xl/page:w-auto">
                    {/* Phones get one primary action and a menu; wider screens show all three */}
                    <LogTimeButton
                        className={cn(headerActionClass, "hidden @xl/page:inline-flex")}
                        projects={loggableProjects}
                        rateDefaults={{ currency: profile.currency, hourly_rate: profile.hourly_rate }}
                        defaultProjectId={lastLoggedProjectId}
                        locale={locale}
                        open={logTimeOpen}
                        onOpenChange={setLogTimeOpen}
                    />
                    <CreateProjectDialog
                        open={newProjectOpen}
                        onOpenChange={setNewProjectOpen}
                        trigger={
                            <Button variant="outline" className={cn(headerActionClass, "hidden @xl/page:inline-flex")}>
                                <FolderPlusIcon aria-hidden />
                                New project
                            </Button>
                        }
                    />
                    <Button asChild className={cn(headerActionClass, "flex-1 @xl/page:flex-none")}>
                        <Link href="/invoices/new">
                            <PlusIcon aria-hidden />
                            New invoice
                        </Link>
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className={cn(headerActionClass, "w-11 px-0 @xl/page:hidden")} aria-label="More actions">
                                <EllipsisIcon aria-hidden />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-44">
                            {loggableProjects.length > 0 && (
                                <DropdownMenuItem onSelect={() => setLogTimeOpen(true)}>
                                    <ClockIcon aria-hidden />
                                    Log time
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onSelect={() => setNewProjectOpen(true)}>
                                <FolderPlusIcon aria-hidden />
                                New project
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </header>

            <div className={cn(gridClass, insightsOpen ? areasOpen : areasClosed)}>
                {insightsOpen && (
                    <ClientInsights
                        data={coreData}
                        profile={profile}
                        id={INSIGHTS_ID}
                        className="animate-enter order-2 [view-transition-name:dash-insights] @4xl/page:order-none @4xl/page:[grid-area:insights]"
                    />
                )}
                {/* The same elements in both states, so nothing remounts when the band opens */}
                <div className={insightsOpen ? "contents" : cn(columnClosed, "@4xl/page:col-start-1 @4xl/page:row-span-2 @4xl/page:row-start-1")}>
                    <NeedsAttention
                        data={coreData}
                        locale={locale}
                        recentlyPaid={recentlyPaid}
                        className="order-3 [view-transition-name:dash-attention] @4xl/page:order-none @4xl/page:self-stretch @4xl/page:[grid-area:attention]"
                    />

                    <div className="contents @4xl/page:block @4xl/page:self-start @4xl/page:rounded-panel @4xl/page:bg-card @4xl/page:px-[26px] @4xl/page:pt-[22px] @4xl/page:pb-2 @4xl/page:[grid-area:work] @4xl/page:[view-transition-name:dash-work]">
                        <ActiveProjects data={coreData} className={cn(workSectionClass, "order-4 @4xl/page:order-none")} />
                        <UnpaidInvoices
                            data={coreData}
                            locale={locale}
                            recentlyPaid={recentlyPaid}
                            className={cn(workSectionClass, "order-6 @4xl/page:order-none @4xl/page:mt-4 @4xl/page:border-t @4xl/page:pt-[22px]")}
                        />
                    </div>
                </div>

                <div className={insightsOpen ? "contents" : cn(columnClosed, "@4xl/page:col-start-2 @4xl/page:row-span-2 @4xl/page:row-start-1")}>
                    <Statement
                        data={coreData}
                        profile={profile}
                        insightsOpen={insightsOpen}
                        // The panels morph to their new places rather than jumping
                        onToggleInsights={() => withViewTransition(() => setInsightsOpen((open) => !open))}
                        insightsId={INSIGHTS_ID}
                        className="order-1 [view-transition-name:dash-statement] @4xl/page:order-none @4xl/page:self-stretch @4xl/page:[grid-area:statement]"
                    />
                    <div className="contents @4xl/page:flex @4xl/page:flex-col @4xl/page:self-start @4xl/page:[grid-area:side] @4xl/page:[view-transition-name:dash-side]">
                        <UpcomingDeadlines
                            data={coreData}
                            locale={locale}
                            className={cn(sideSectionClass, "order-5 pt-2 @4xl/page:order-none @4xl/page:pt-[22px]")}
                        />
                        <RecentActivity
                            coreData={coreData}
                            locale={locale}
                            className={cn(
                                sideSectionClass,
                                "relative order-7 pt-2 @4xl/page:order-none @4xl/page:mt-4 @4xl/page:pt-5",
                                "@4xl/page:before:absolute @4xl/page:before:inset-x-2 @4xl/page:before:top-0 @4xl/page:before:h-px @4xl/page:before:bg-border"
                            )}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
