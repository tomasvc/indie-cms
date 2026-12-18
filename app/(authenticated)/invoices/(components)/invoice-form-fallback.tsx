import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder for the new/edit invoice form while its data loads: the shape of the document it becomes. */
export function InvoiceFormFallback() {
    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6" aria-busy="true">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="grid gap-2">
                    <Skeleton className="h-9 w-56" />
                    <Skeleton className="h-4 w-80" />
                </div>
                <div className="flex gap-2">
                    <Skeleton className="h-11 w-24 rounded-control" />
                    <Skeleton className="h-11 w-36 rounded-control" />
                </div>
            </div>

            <div className="grid gap-8 rounded-panel bg-card px-5 py-6 @lg/page:px-10 @lg/page:py-9">
                <div className="grid gap-3">
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-11 w-56 rounded-control" />
                </div>
                <div className="grid gap-6 @3xl/page:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="grid gap-2">
                            <Skeleton className="h-3.5 w-16" />
                            <Skeleton className="h-11 w-full rounded-control" />
                        </div>
                    ))}
                </div>
                <div className="grid gap-3">
                    {[0, 1].map((i) => <Skeleton key={i} className="h-11 w-full rounded-control" />)}
                </div>
                <div className="ml-auto grid w-full max-w-80 gap-2.5">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-7 w-full" />
                </div>
            </div>
        </div>
    );
}
