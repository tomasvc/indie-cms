"use client";

import { useState } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { FolderPlusIcon, PlusIcon } from "lucide-react";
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
import { LogTimeButton } from "./log-time-button";
import { DashboardFallback } from "./dashboard-fallback";
import { useRecentlyPaid } from "./recently-paid";
import { headerActionClass, panelClass } from "./workroom";

const INSIGHTS_ID = "client-insights";

/*
 * Desktop: attention beside the statement, the insights band across both when open,
 * then projects and invoices in one panel beside deadlines and activity on the paper.
 * Phones: one column ordered statement, insights, attention, projects, deadlines, invoices, activity;
 * the two wrappers dissolve (display: contents) so their sections can take those places.
 */
const gridClass = "flex flex-col gap-4 @4xl/dash:grid @4xl/dash:grid-cols-[minmax(0,728fr)_minmax(19rem,396fr)] @4xl/dash:items-start @4xl/dash:gap-5";
// Closed: two independent stacks, so neither column waits for the other's height.
const areasClosed = "@4xl/dash:[grid-template-areas:'left_right']";
// Open: the band needs rows, so the column wrappers dissolve and their sections take named areas.
const areasOpen = "@4xl/dash:[grid-template-areas:'attention_statement'_'insights_insights'_'work_side']";
const columnClosed = "contents @4xl/dash:flex @4xl/dash:min-w-0 @4xl/dash:flex-col @4xl/dash:gap-5";

/** On phones each of these is its own panel; on desktop they share the work panel. */
const workSectionClass = cn(panelClass, "@4xl/dash:rounded-none @4xl/dash:bg-transparent @4xl/dash:p-0");
const sideSectionClass = "px-[18px] @4xl/dash:px-2";

export function DashboardContent() {
    const { data: profile } = useQuery(profileQuery);
    const { data: coreData } = useQuery(dashboardQuery);
    const { data: previousVisit } = useQuery(dashboardVisitQuery);
    // Shared by both invoice lists, so paying from one shows "Paid" in the other too
    const recentlyPaid = useRecentlyPaid();
    const [insightsOpen, setInsightsOpen] = useState(false);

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

    return (
        <div className="flex w-full flex-1 flex-col gap-5 pb-6 animate-fadein @4xl/dash:gap-6">
            <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 @4xl/dash:pt-1">
                <div className="min-w-0 flex-1 basis-80">
                    <div className="flex items-baseline justify-between gap-x-12 gap-y-1 @xl/dash:justify-start">
                        <h1 className="text-[32px] leading-[1.1] font-bold tracking-[-0.03em] @4xl/dash:text-[36px]">Dashboard</h1>
                        <p className="text-[15px] font-medium text-muted-foreground">
                            <time dateTime={now.toISOString().slice(0, 10)}>
                                <span className="@xl/dash:hidden">{shortDate}</span>
                                <span className="hidden @xl/dash:inline">{longDate}</span>
                            </time>
                        </p>
                    </div>
                    <SinceLastVisit data={coreData} previousVisit={previousVisit} locale={locale} currency={currency} />
                </div>
                <div className="flex w-full flex-wrap gap-2 *:flex-auto @xl/dash:w-auto @xl/dash:*:flex-none">
                    <LogTimeButton
                        className={headerActionClass}
                        projects={coreData.projects
                            .filter((project) => project.status === "active" || project.status === "review")
                            .map((project) => ({ id: project.id, title: project.title, currency: project.currency, hourly_rate: project.hourly_rate }))}
                        profileRate={Number(profile.hourly_rate) > 0 ? Number(profile.hourly_rate) : 0}
                        defaultProjectId={lastLoggedProjectId}
                    />
                    <CreateProjectDialog
                        trigger={
                            <Button variant="outline" className={headerActionClass}>
                                <FolderPlusIcon className="hidden @xl/dash:block" aria-hidden />
                                New project
                            </Button>
                        }
                    />
                    <Button asChild className={headerActionClass}>
                        <Link href="/invoices/new">
                            <PlusIcon aria-hidden />
                            New invoice
                        </Link>
                    </Button>
                </div>
            </header>

            <div className={cn(gridClass, insightsOpen ? areasOpen : areasClosed)}>
                {insightsOpen && (
                    <ClientInsights
                        data={coreData}
                        profile={profile}
                        id={INSIGHTS_ID}
                        className="order-2 @4xl/dash:order-none @4xl/dash:[grid-area:insights]"
                    />
                )}
                {/* The same elements in both states, so nothing remounts when the band opens */}
                <div className={insightsOpen ? "contents" : cn(columnClosed, "@4xl/dash:[grid-area:left]")}>
                    <NeedsAttention
                        data={coreData}
                        locale={locale}
                        recentlyPaid={recentlyPaid}
                        className="order-3 @4xl/dash:order-none @4xl/dash:[grid-area:attention]"
                    />

                    <div className="contents @4xl/dash:block @4xl/dash:rounded-[21px] @4xl/dash:bg-card @4xl/dash:px-[26px] @4xl/dash:pt-[22px] @4xl/dash:pb-2 @4xl/dash:[grid-area:work]">
                        <ActiveProjects data={coreData} className={cn(workSectionClass, "order-4 @4xl/dash:order-none")} />
                        <UnpaidInvoices
                            data={coreData}
                            locale={locale}
                            currency={currency}
                            recentlyPaid={recentlyPaid}
                            className={cn(workSectionClass, "order-6 @4xl/dash:order-none @4xl/dash:mt-4 @4xl/dash:border-t @4xl/dash:pt-[22px]")}
                        />
                    </div>
                </div>

                <div className={insightsOpen ? "contents" : cn(columnClosed, "@4xl/dash:[grid-area:right]")}>
                    <Statement
                        data={coreData}
                        profile={profile}
                        insightsOpen={insightsOpen}
                        onToggleInsights={() => setInsightsOpen((open) => !open)}
                        insightsId={INSIGHTS_ID}
                        className="order-1 @4xl/dash:order-none @4xl/dash:[grid-area:statement]"
                    />
                    <div className="contents @4xl/dash:flex @4xl/dash:flex-col @4xl/dash:[grid-area:side]">
                        <UpcomingDeadlines
                            data={coreData}
                            locale={locale}
                            className={cn(sideSectionClass, "order-5 pt-2 @4xl/dash:order-none @4xl/dash:pt-[22px]")}
                        />
                        <RecentActivity
                            coreData={coreData}
                            locale={locale}
                            className={cn(
                                sideSectionClass,
                                "relative order-7 pt-2 @4xl/dash:order-none @4xl/dash:mt-4 @4xl/dash:pt-5",
                                "@4xl/dash:before:absolute @4xl/dash:before:inset-x-2 @4xl/dash:before:top-0 @4xl/dash:before:h-px @4xl/dash:before:bg-border"
                            )}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
