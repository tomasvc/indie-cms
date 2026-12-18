import { Skeleton } from "@/components/ui/skeleton";
import { panelClass } from "@/components/workroom";
import { cn } from "@/lib/utils";

/** A field: its label over a 44px control. */
function FieldSkeleton({ className, label = "w-24" }: { className?: string; label?: string }) {
    return (
        <div className={cn("grid gap-1.5", className)}>
            <Skeleton className={cn("h-4", label)} />
            <Skeleton className="h-11 w-full rounded-control" />
        </div>
    );
}

/** One `FormSection`: title and note in the 13rem column, its fields beside them. */
function SectionSkeleton({ first, children }: { first?: boolean; children: React.ReactNode }) {
    return (
        <div className={cn("grid gap-4 py-6 @3xl/page:grid-cols-[13rem_minmax(0,1fr)] @3xl/page:gap-10", first ? "pt-3" : "border-t")}>
            <div className="grid content-start gap-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-3.5 w-44" />
            </div>
            <div className="grid min-w-0 gap-4">{children}</div>
        </div>
    );
}

/**
 * Settings while it loads, section for section: On your invoices, Defaults, Region, Photo, the
 * save row, then Password. Nothing moves when the real page replaces it.
 */
export function SettingsFallback() {
    return (
        <div className="flex max-w-4xl flex-col gap-6" aria-busy="true" aria-label="Loading settings">
            <Skeleton className="h-9 w-40 @4xl/page:h-10" />
            <div className={cn(panelClass, "pt-2 pb-2 @2xl/page:pt-3")}>
                <SectionSkeleton first>
                    <div className="grid gap-4 @md/page:grid-cols-2">
                        <FieldSkeleton label="w-20" />
                        <FieldSkeleton label="w-28" />
                    </div>
                    <FieldSkeleton label="w-16" />
                    <FieldSkeleton label="w-36" className="@md/page:max-w-[calc(50%-0.5rem)]" />
                </SectionSkeleton>
                <SectionSkeleton>
                    <div className="grid gap-4 @md/page:grid-cols-2">
                        <FieldSkeleton />
                        <FieldSkeleton label="w-16" />
                    </div>
                </SectionSkeleton>
                <SectionSkeleton>
                    <div className="grid gap-4 @md/page:grid-cols-2">
                        <FieldSkeleton label="w-20" />
                        <FieldSkeleton label="w-20" />
                    </div>
                </SectionSkeleton>
                <SectionSkeleton>
                    <div className="flex items-center gap-4">
                        <Skeleton className="size-14 rounded-full" />
                        <Skeleton className="h-11 w-32 rounded-control" />
                    </div>
                    <Skeleton className="h-3.5 w-72 max-w-full" />
                </SectionSkeleton>
                <div className="flex justify-end border-t py-5">
                    <Skeleton className="h-11 w-32 rounded-control" />
                </div>
                <SectionSkeleton>
                    <div className="grid gap-4 @md/page:grid-cols-2">
                        <FieldSkeleton label="w-28" />
                        <FieldSkeleton label="w-24" />
                    </div>
                    <div className="flex justify-end">
                        <Skeleton className="h-11 w-36 rounded-control" />
                    </div>
                </SectionSkeleton>
            </div>
        </div>
    );
}
