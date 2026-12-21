import { Skeleton } from "@/components/ui/skeleton";
import { pageTitleClass } from "@/components/workroom";

export function InvoicesPageFallback() {
    return (
        <div className="flex min-w-0 flex-col gap-5 @4xl/page:gap-6" aria-busy="true">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className={pageTitleClass}>Invoices</h1>
                <Skeleton className="h-11 w-full rounded-control @xl/page:w-36" />
            </div>
            <div className="grid gap-4 rounded-panel bg-card px-[18px] py-5 @2xl/page:px-[26px] @2xl/page:py-6">
                <div className="grid gap-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-9 w-40" /></div>
                <Skeleton className="h-3.5 w-full rounded-mark" />
                <div className="grid grid-cols-2 gap-x-7 gap-y-5 @2xl/page:flex">
                    {[0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-32" />)}
                </div>
            </div>
            <div className="grid items-start gap-4 @split/page:grid-cols-[minmax(17rem,21.5rem)_minmax(0,1fr)] @split/page:gap-6 @5xl/page:grid-cols-[minmax(19rem,23.75rem)_minmax(0,1fr)]">
                <div className="flex flex-col gap-2">
                    <div className="flex gap-1">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-11 flex-1 rounded-control" />)}</div>
                    <Skeleton className="h-11 w-full rounded-control" />
                    {[0, 1, 2].map((i) => <Skeleton key={i} className="h-[74px] w-full rounded-card" />)}
                </div>
                <div className="hidden gap-3.5 @split/page:grid">
                    <Skeleton className="h-11 w-full rounded-control" />
                    <InvoiceDocumentSkeleton />
                </div>
            </div>
        </div>
    );
}

/** The invoice document while its line items load. */
export function InvoiceDocumentSkeleton() {
    return (
        <div className="grid gap-7 rounded-panel bg-card px-5 py-6 @lg/page:px-10 @lg/page:py-9" aria-busy="true">
            <div className="flex justify-between gap-4">
                <div className="grid gap-2"><Skeleton className="h-8 w-32" /><Skeleton className="h-4 w-20" /></div>
                <Skeleton className="h-8 w-20 rounded-badge" />
            </div>
            <div className="grid grid-cols-2 gap-5 @3xl/page:grid-cols-4">
                {[0, 1, 2, 3].map((i) => <div key={i} className="grid gap-2"><Skeleton className="h-3.5 w-16" /><Skeleton className="h-4 w-28" /></div>)}
            </div>
            <div className="grid gap-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-5 w-full" />)}
            </div>
            <Skeleton className="ml-auto h-7 w-56" />
        </div>
    );
}
