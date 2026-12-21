"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { BellRingIcon, CircleCheckIcon, FileWarningIcon, FileXIcon, FlagIcon, FolderCheckIcon, FolderPlusIcon, MessageSquareTextIcon, PencilLineIcon, ReceiptTextIcon, SendIcon, UserPlusIcon, UserRoundIcon } from "lucide-react";
import { getRecentActivity, type ActivityItem, type ActivityKind } from "@/lib/dashboard/recent-activity";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import { FoldToggle, SectionTitle, shortDate } from "@/components/workroom";
import { EmptyState } from "@/components/empty-state";

const ICONS: Record<ActivityKind, React.ComponentType<{ className?: string }>> = {
    paid: ReceiptTextIcon,
    "part-paid": ReceiptTextIcon,
    sent: SendIcon,
    reminded: BellRingIcon,
    voided: FileXIcon,
    revised: PencilLineIcon,
    overdue: FileWarningIcon,
    finished: CircleCheckIcon,
    milestone: FlagIcon,
    completed: FolderCheckIcon,
    note: MessageSquareTextIcon,
    "new-project": FolderPlusIcon,
    "new-client": UserPlusIcon,
    "follow-up": UserRoundIcon,
};

/** The last few things that happened, one line each, newest first. */
export function RecentActivity({ coreData, locale, className }: { coreData: DashboardCoreData; locale: string; className?: string }) {
    const today = todayISO();
    const activity = getRecentActivity(coreData, 6, today, locale);
    const [open, setOpen] = useState(false);
    const listId = useId();
    const localDay = (timestamp: string) => {
        // Timestamps are shown on the user's local calendar day; date-only events already are one
        const date = new Date(timestamp);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    };
    const activityDay = (item: ActivityItem) => (item.dateOnly ? item.timestamp.slice(0, 10) : localDay(item.timestamp));

    return (
        <section aria-labelledby="activity-title" className={cn("@container", className)}>
            <div className="relative flex min-h-11 items-center justify-between gap-3 @4xl/page:mb-2 @4xl/page:min-h-0">
                <SectionTitle id="activity-title">Recent activity</SectionTitle>
                {activity.length > 0 && (
                    <FoldToggle
                        open={open}
                        onToggle={() => setOpen((value) => !value)}
                        controls={listId}
                        label="recent activity"
                        summary={shortDate(activityDay(activity[0]), locale, today)}
                    />
                )}
            </div>
            {activity.length === 0 ? (
                <EmptyState size="compact" art="activity" title="Nothing yet">Payments, sent invoices, logged calls and finished work will show up here.</EmptyState>
            ) : (
                <ul id={listId} className={cn(!open && "hidden @4xl/page:block")}>
                    {activity.map((item) => {
                        const Icon = ICONS[item.kind];
                        const day = activityDay(item);
                        return (
                            <li key={item.id}>
                                <Link
                                    href={item.href}
                                    className="-mx-2 grid min-h-11 grid-cols-[18px_minmax(0,1fr)_auto] items-start gap-2.5 rounded-badge px-2 py-2.5 text-body font-medium transition-colors hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                                >
                                    <Icon className="mt-px size-[18px] text-muted-foreground" aria-hidden />
                                    {/* Two lines: the part that matters (the amount, who it went to) comes last */}
                                    <span className="line-clamp-2">{item.text}</span>
                                    <time dateTime={day} className="mt-px text-meta text-muted-foreground tabular-nums">{shortDate(day, locale, today)}</time>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
