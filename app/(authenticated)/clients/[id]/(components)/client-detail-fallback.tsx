import { Skeleton } from "@/components/ui/skeleton";
import { panelClass } from "@/components/workroom";

/** Same frame as the client page: header, the work panel and the notes log, the money and contact aside. */
export function ClientDetailFallback() {
    return (
        <div className="flex flex-col gap-6 @4xl/page:gap-8" aria-busy="true" aria-label="Loading client">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Skeleton className="size-14 rounded-card" />
                    <div className="flex flex-col gap-2">
                        <Skeleton className="h-9 w-56" />
                        <Skeleton className="h-4 w-44" />
                    </div>
                </div>
                <div className="flex gap-2">
                    {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-11 w-32 rounded-control" />)}
                </div>
            </div>
            <div className="grid items-start gap-6 @4xl/page:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="flex flex-col gap-6">
                    <div className={panelClass}>
                        {[0, 1].map((panel) => (
                            <div key={panel} className={panel > 0 ? "mt-3 border-t pt-5" : undefined}>
                                <Skeleton className="h-5 w-24" />
                                <div className="mt-2">
                                    {[0, 1, 2].map((i) => (
                                        <div key={i} className="flex items-center gap-3.5 border-t py-3.5 first:border-t-0">
                                            <Skeleton className="size-10 rounded-control" />
                                            <div className="flex flex-1 flex-col gap-1.5">
                                                <Skeleton className="h-4 w-2/5" />
                                                <Skeleton className="h-3 w-1/4" />
                                            </div>
                                            <Skeleton className="h-4 w-16" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className={panelClass}>
                        <Skeleton className="h-5 w-16" />
                        {[0, 1].map((i) => (
                            <div key={i} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 border-t py-3.5 first:border-t-0">
                                <Skeleton className="h-4 w-12" />
                                <div className="flex flex-col gap-1.5">
                                    <Skeleton className="h-3 w-14" />
                                    <Skeleton className="h-4 w-4/5" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="flex flex-col gap-3 px-2">
                    <Skeleton className="h-5 w-20" />
                    {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
                </div>
            </div>
        </div>
    );
}
