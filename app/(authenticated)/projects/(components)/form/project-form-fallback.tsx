import { Skeleton } from "@/components/ui/skeleton";
import { panelClass } from "@/components/workroom";
import { cn } from "@/lib/utils";

function FieldSkeleton({ label = "w-20", tall, className }: { label?: string; tall?: boolean; className?: string }) {
    return (
        <div className={cn("grid gap-2", className)}>
            <Skeleton className={cn("h-4", label)} />
            <Skeleton className={cn("w-full rounded-control", tall ? "h-20" : "h-11")} />
        </div>
    );
}

function SectionSkeleton({ first, children }: { first?: boolean; children: React.ReactNode }) {
    return (
        <div className={cn("grid gap-4 py-6 @3xl/page:grid-cols-[13rem_minmax(0,1fr)] @3xl/page:gap-10", first ? "pt-3" : "border-t")}>
            <div className="grid content-start gap-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-3.5 w-40" />
            </div>
            <div className="grid max-w-2xl min-w-0 gap-5">{children}</div>
        </div>
    );
}

const Chips = ({ widths }: { widths: string[] }) => (
    <div className="grid gap-2">
        <Skeleton className="h-4 w-24" />
        <div className="flex flex-wrap gap-2">
            {widths.map((width, index) => <Skeleton key={index} className={cn("h-10 rounded-control", width)} />)}
        </div>
    </div>
);

/** Edit project while it loads: the same header, sections and save bar as the form. */
export function ProjectFormFallback() {
    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6" aria-busy="true" aria-label="Loading project">
            <div className="flex flex-col gap-2.5">
                <Skeleton className="h-9 w-56 @4xl/page:h-10" />
                <Skeleton className="h-4 w-40" />
            </div>
            <div className={cn(panelClass, "pb-0 @2xl/page:pb-0")}>
                <SectionSkeleton first>
                    <FieldSkeleton label="w-10" />
                    <FieldSkeleton label="w-24" tall />
                    <FieldSkeleton label="w-20" />
                    <div className="grid gap-2">
                        <Skeleton className="h-4 w-14" />
                        <div className="flex flex-wrap gap-2">
                            {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="size-9 rounded-control" />)}
                        </div>
                    </div>
                    <FieldSkeleton label="w-10" />
                </SectionSkeleton>
                <SectionSkeleton>
                    <FieldSkeleton label="w-14" />
                </SectionSkeleton>
                <SectionSkeleton>
                    <Chips widths={["w-24", "w-20"]} />
                    <div className="grid gap-4 @md/page:grid-cols-2">
                        <FieldSkeleton label="w-16" />
                    </div>
                    <div className="grid gap-4 @md/page:grid-cols-2">
                        <FieldSkeleton label="w-10" />
                        <FieldSkeleton label="w-24" />
                    </div>
                </SectionSkeleton>
                <SectionSkeleton>
                    <div className="grid gap-4 @md/page:grid-cols-2">
                        <FieldSkeleton />
                        <FieldSkeleton />
                    </div>
                </SectionSkeleton>
                <SectionSkeleton>
                    <Chips widths={["w-16", "w-20", "w-16", "w-24", "w-20", "w-24", "w-20"]} />
                    <Chips widths={["w-14", "w-20", "w-14"]} />
                </SectionSkeleton>
                <div className="-mx-[18px] flex justify-end gap-2 rounded-b-panel border-t px-[18px] py-3.5 @2xl/page:-mx-[26px] @2xl/page:px-[26px]">
                    <Skeleton className="h-11 w-24 rounded-control" />
                    <Skeleton className="h-11 w-36 rounded-control" />
                </div>
            </div>
        </div>
    );
}
