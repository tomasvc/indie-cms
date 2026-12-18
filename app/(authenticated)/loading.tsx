import { Skeleton } from "@/components/ui/skeleton";
import { panelClass } from "@/components/workroom";
import { cn } from "@/lib/utils";

/** Generic page frame while a route loads: a page header, then one panel of rows. */
export default function Loading() {
    return (
        <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-10 w-48" />
                    <Skeleton className="h-4 w-64" />
                </div>
                <Skeleton className="h-11 w-36 rounded-control" />
            </div>
            <div className={cn(panelClass, "pb-4")}>
                <Skeleton className="h-5 w-28" />
                {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-center gap-3.5 border-t py-3.5 first:border-t-0 first:mt-2">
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
    );
}
