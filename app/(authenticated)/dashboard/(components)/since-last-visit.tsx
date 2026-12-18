import { HistoryIcon } from "lucide-react";
import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { getSinceLastVisit } from "@/lib/dashboard/since-last-visit";
import { daysBetween, todayISO } from "@/lib/money";
import { moneyTotals } from "@/components/workroom";

/** A one-line catch-up under the page title after time away. Hidden when nothing happened. */
export function SinceLastVisit({ data, previousVisit, locale, currency }: {
    data: DashboardCoreData;
    previousVisit: string | null;
    locale: string;
    currency: string;
}) {
    if (!previousVisit) return null;
    const today = todayISO();
    const days = daysBetween(today, previousVisit);
    if (days < 1) return null;

    const summary = getSinceLastVisit(data, previousVisit, today);
    if (summary.isEmpty) return null;

    const parts = [
        summary.paid.count > 0 && `${moneyTotals(summary.paid.totals, locale, currency)} received`,
        summary.becameOverdue.count > 0 && `${summary.becameOverdue.count} ${summary.becameOverdue.count === 1 ? "invoice" : "invoices"} went overdue`,
        summary.deadlinesMissed > 0 && `${summary.deadlinesMissed} task ${summary.deadlinesMissed === 1 ? "deadline" : "deadlines"} passed`,
        summary.tasksDone > 0 && `${summary.tasksDone} ${summary.tasksDone === 1 ? "task" : "tasks"} finished`,
    ].filter((part): part is string => Boolean(part));
    const list = new Intl.ListFormat("en", { type: "conjunction" }).format(parts);

    return (
        <p className="mt-2 flex items-start gap-2 text-body font-medium text-muted-foreground @xl/page:text-title">
            <HistoryIcon className="mt-[3px] hidden size-4 shrink-0 @xl/page:block" aria-hidden />
            <span className="text-pretty">{days === 1 ? "Since yesterday" : `Since your visit ${days} days ago`}: {list}.</span>
        </p>
    );
}
