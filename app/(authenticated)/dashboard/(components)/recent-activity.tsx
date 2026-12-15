import Link from "next/link";
import { CircleCheckIcon, FileWarningIcon, FolderPlusIcon, ReceiptTextIcon, SendIcon, UserPlusIcon, UserRoundIcon } from "lucide-react";
import { getRecentActivity, type ActivityItem } from "@/lib/dashboard/recent-activity";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import { SectionTitle, shortDate } from "./workroom";

const ICONS: Record<ActivityItem["kind"], React.ComponentType<{ className?: string }>> = {
    paid: ReceiptTextIcon,
    sent: SendIcon,
    overdue: FileWarningIcon,
    finished: CircleCheckIcon,
    "new-project": FolderPlusIcon,
    "new-client": UserPlusIcon,
    "follow-up": UserRoundIcon,
};

/** The last few things that happened, one line each, newest first. */
export function RecentActivity({ coreData, locale, className }: { coreData: DashboardCoreData; locale: string; className?: string }) {
    const today = todayISO();
    const activity = getRecentActivity(coreData, 6, today);
    const localDay = (timestamp: string) => {
        // Timestamps are shown on the user's local calendar day; date-only events already are one
        const date = new Date(timestamp);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    };

    return (
        <section aria-labelledby="activity-title" className={cn("@container", className)}>
            <SectionTitle id="activity-title" className="mb-2">Recent activity</SectionTitle>
            {activity.length === 0 ? (
                <p className="py-3 text-[14px] font-medium text-muted-foreground">Payments, finished tasks and new work will show up here.</p>
            ) : (
                <ul>
                    {activity.map((item) => {
                        const Icon = ICONS[item.kind];
                        const day = item.dateOnly ? item.timestamp.slice(0, 10) : localDay(item.timestamp);
                        return (
                            <li key={item.id}>
                                <Link
                                    href={item.href}
                                    className="-mx-2 grid min-h-11 grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[10px] px-2 py-2.5 text-[14px] font-medium transition-colors hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                                >
                                    <Icon className="size-[18px] text-muted-foreground" aria-hidden />
                                    <span className="truncate">{item.text}</span>
                                    <time dateTime={day} className="text-[13px] text-muted-foreground tabular-nums">{shortDate(day, locale, today)}</time>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
