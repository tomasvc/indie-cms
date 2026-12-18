import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { panelClass } from "@/components/workroom";

/** The dashboard's shape while data loads: same regions, same order, same panels as the real page. */
export function DashboardFallback() {
    return (
        <div className="flex w-full flex-1 flex-col gap-5 pb-6 @4xl/page:gap-6" aria-busy="true" aria-label="Loading dashboard">
            <div className="flex flex-wrap items-start justify-between gap-4 @4xl/page:pt-1">
                <div className="flex-1 basis-80">
                    <Skeleton className="h-9 w-48 bg-card" />
                    <Skeleton className="mt-3 h-4 w-72 max-w-full bg-card" />
                </div>
                <div className="flex w-full gap-2 @xl/page:w-auto">
                    <Skeleton className="h-11 flex-1 rounded-control bg-card @xl/page:w-24 @xl/page:flex-none" />
                    <Skeleton className="h-11 flex-1 rounded-control bg-card @xl/page:w-32 @xl/page:flex-none" />
                    <Skeleton className="h-11 flex-1 rounded-control bg-card @xl/page:w-36 @xl/page:flex-none" />
                </div>
            </div>

            <div className="flex flex-col gap-4 @4xl/page:grid @4xl/page:grid-cols-[minmax(0,728fr)_minmax(19rem,396fr)] @4xl/page:gap-5">
                <div className="order-1 flex flex-col gap-4 rounded-panel bg-wr-statement p-[18px] @2xl/page:p-6 @4xl/page:order-2">
                    <Skeleton className="h-4 w-28 bg-wr-seam" />
                    <Skeleton className="h-10 w-44 bg-wr-seam @4xl/page:h-12" />
                    <Skeleton className="h-4 w-56 bg-wr-seam" />
                    <div className="grid grid-cols-2 gap-4 border-t border-wr-seam pt-4">
                        <Skeleton className="h-12 bg-wr-seam" />
                        <Skeleton className="h-12 bg-wr-seam" />
                    </div>
                </div>
                <div className={cn(panelClass, "order-2 @4xl/page:order-1")}>
                    <Skeleton className="h-7 w-48" />
                    <div className="divide-y">
                        {[0, 1, 2].map((row) => (
                            <div key={row} className="flex items-center gap-3.5 py-4">
                                <Skeleton className="size-10 shrink-0 rounded-control" />
                                <div className="flex-1">
                                    <Skeleton className="h-4 w-3/5" />
                                    <Skeleton className="mt-2 h-3 w-2/5" />
                                </div>
                                <Skeleton className="hidden h-10 w-36 rounded-control @xl/page:block" />
                            </div>
                        ))}
                    </div>
                </div>
                <div className={cn(panelClass, "order-3")}>
                    <Skeleton className="h-5 w-40" />
                    <div className="divide-y">
                        {[0, 1, 2].map((row) => (
                            <div key={row} className="flex items-center gap-3.5 py-3.5">
                                <Skeleton className="size-10 shrink-0 rounded-control" />
                                <Skeleton className="h-4 flex-1" />
                                <Skeleton className="h-2 w-24 rounded-full" />
                            </div>
                        ))}
                    </div>
                </div>
                <div className="order-4 flex flex-col gap-3 px-[18px] pt-2 @4xl/page:px-2 @4xl/page:pt-[22px]">
                    <Skeleton className="h-5 w-36 bg-card" />
                    {[0, 1, 2].map((row) => (
                        <div key={row} className="flex items-center gap-3">
                            <Skeleton className="h-11 w-[4.75rem] rounded-control bg-card" />
                            <Skeleton className="h-4 flex-1 bg-card" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
