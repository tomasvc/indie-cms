import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { panelClass } from "@/components/workroom";
import { cn } from "@/lib/utils";

/** Same frame as the project sheet: header with the colour tile, tabs, scope, the schedule, then milestones, tasks and time beside the money. */
export function ProjectDetailFallback() {
    return (
        <div className="flex flex-col gap-5 @4xl/page:gap-6" aria-busy="true" aria-label="Loading project">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Skeleton className="size-14 rounded-card" />
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-9 w-64" />
                        <Skeleton className="h-4 w-48" />
                    </div>
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-11 w-20 rounded-control" />
                    <Skeleton className="h-11 w-28 rounded-control" />
                    <Skeleton className="size-11 rounded-control" />
                </div>
            </div>

            <Tabs defaultValue="overview" className="flex flex-col gap-4 @4xl/page:gap-5">
                <TabsList variant="line" className="w-full justify-start gap-5 overflow-hidden @xl/page:gap-8">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="tasks">Tasks</TabsTrigger>
                    <TabsTrigger value="time">Time</TabsTrigger>
                    <TabsTrigger value="expenses">Expenses</TabsTrigger>
                    <TabsTrigger value="invoices">Invoices</TabsTrigger>
                </TabsList>

                <div className={cn(panelClass, "pb-5 @2xl/page:pb-6")}>
                    <Skeleton className="h-5 w-16" />
                    <div className="mt-3 grid gap-5 @2xl:grid-cols-2 @2xl:gap-8">
                        {[0, 1].map((i) => (
                            <div key={i} className="grid gap-1.5">
                                <Skeleton className="h-3.5 w-20" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-3/4" />
                            </div>
                        ))}
                    </div>
                </div>
                <div className={cn(panelClass, "pb-5 @2xl/page:pb-6")}>
                    <div className="flex justify-between">
                        <Skeleton className="h-5 w-24" />
                        <Skeleton className="h-5 w-20" />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-x-4">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="grid gap-1.5">
                                <Skeleton className="h-3.5 w-14" />
                                <Skeleton className="h-5 w-20" />
                            </div>
                        ))}
                    </div>
                    <div className="mt-5 grid gap-4">
                        {[0, 1].map((i) => <Skeleton key={i} className="h-4 w-full" />)}
                    </div>
                </div>
                <div className="grid items-start gap-4 @4xl/page:grid-cols-[minmax(0,1fr)_19rem] @4xl/page:gap-6">
                    <div className="flex flex-col gap-4 @4xl/page:gap-5">
                        {[0, 1, 2].map((panel) => (
                            <div key={panel} className={cn(panelClass, "pb-4")}>
                                <Skeleton className="h-5 w-20" />
                                {[0, 1, 2].map((i) => <Skeleton key={i} className="mt-4 h-6 w-full" />)}
                            </div>
                        ))}
                    </div>
                    <div className="flex flex-col gap-3 px-2">
                        <Skeleton className="h-5 w-20" />
                        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
                    </div>
                </div>
            </Tabs>
        </div>
    );
}
