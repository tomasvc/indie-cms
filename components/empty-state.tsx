import { CheckIcon, ClockIcon, FolderPlusIcon, PaperclipIcon, ReceiptTextIcon, SearchIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type EmptyArt = "projects" | "clients" | "invoices" | "tasks" | "time" | "expenses" | "activity" | "deadlines" | "search";

/**
 * An empty list, drawn with the product's own pieces: a couple of fanned mini rows (project
 * marks, an invoice with its stamp, tick boxes, a date pill) in place of the rows that will come.
 * `panel` is for a page's main list; `compact` sits inside a panel section or on the paper.
 */
export function EmptyState({ art, title, children, action, size = "panel", className }: {
    art: EmptyArt;
    title: string;
    children?: React.ReactNode;
    action?: React.ReactNode;
    size?: "panel" | "compact";
    className?: string;
}) {
    const compact = size === "compact";
    return (
        <div className={cn("animate-enter flex", compact ? "items-center gap-4 py-4" : "flex-col items-start gap-5 py-7", className)}>
            <div aria-hidden className={cn("shrink-0", compact ? "h-[58px] w-[112px]" : "h-[88px] w-[168px]")}>
                <div className={cn("origin-top-left", compact && "scale-[0.667]")}>
                    <Art art={art} />
                </div>
            </div>
            <div className="min-w-0">
                <p className={cn("font-bold", compact ? "text-body" : "text-title")}>{title}</p>
                {children && <p className={cn("mt-0.5 max-w-prose font-medium text-muted-foreground", compact ? "text-meta" : "text-body")}>{children}</p>}
                {action && <div className={compact ? "mt-2" : "mt-4"}>{action}</div>}
            </div>
        </div>
    );
}

const card = "absolute flex items-center gap-2 rounded-[11px] border bg-card px-2.5";
const bar = "h-[6px] rounded-full bg-border";

/** Two bars standing for a row's title over its meta line. */
function Lines({ widths = ["w-16", "w-10"] }: { widths?: [string, string] }) {
    return (
        <span className="grid gap-1.5">
            <span className={cn(bar, "bg-muted-foreground/35", widths[0])} />
            <span className={cn(bar, widths[1])} />
        </span>
    );
}

function Mark({ color }: { color: string }) {
    return <span className="project-mark size-6 shrink-0 rounded-[7px]" style={{ "--mark": color } as React.CSSProperties} />;
}

function Art({ art }: { art: EmptyArt }) {
    // Every drawing is the same 168 × 88 box: a tilted card behind, a straight one in front
    const back = cn(card, "top-1 left-5 h-11 w-[132px] -rotate-6 bg-wr-tile");
    const front = cn(card, "top-9 left-1 h-12 w-[150px] rotate-2");
    switch (art) {
        case "projects":
            return (
                <div className="relative h-[88px] w-[168px]">
                    <span className={back}><Mark color="oklch(0.4811 0.0726 167)" /><Lines widths={["w-14", "w-9"]} /></span>
                    <span className={cn(card, "top-5 left-9 h-11 w-[128px] rotate-3")}><Mark color="oklch(0.48 0.08 255.5)" /><Lines /></span>
                    <span className={front}><Mark color="oklch(0.483 0.093 309)" /><Lines widths={["w-20", "w-12"]} /><FolderPlusIcon className="ml-auto size-4 text-primary" /></span>
                </div>
            );
        case "clients":
            return (
                <div className="relative h-[88px] w-[168px]">
                    <span className={back}><Lines widths={["w-16", "w-10"]} /><span className={cn(bar, "ml-auto w-8")} /></span>
                    <span className={front}>
                        <Lines widths={["w-20", "w-12"]} />
                        <span className="ml-auto text-caption font-extrabold text-primary tabular-nums">$0</span>
                    </span>
                </div>
            );
        case "invoices":
            return (
                <div className="relative h-[88px] w-[168px]">
                    <span className="absolute top-0 left-6 grid h-[84px] w-[104px] -rotate-3 content-start gap-1.5 rounded-[11px] border bg-card p-2.5">
                        <span className="flex items-start justify-between">
                            <span className={cn(bar, "w-9 bg-muted-foreground/45")} />
                            <span className="-mt-1 -mr-2 scale-[0.62] rotate-6 rounded-[6px] border-2 border-muted-foreground/60 px-1.5 text-caption leading-tight font-extrabold tracking-[0.04em] text-muted-foreground cursor-default select-none">DRAFT</span>
                        </span>
                        <span className={cn(bar, "w-14")} />
                        <span className={cn(bar, "w-16")} />
                        <span className={cn(bar, "w-12")} />
                        <span className="mt-1 flex justify-end"><span className={cn(bar, "w-10 bg-primary/70")} /></span>
                    </span>
                    <span className="absolute top-11 left-[104px] grid size-9 place-items-center rounded-control bg-wr-soft text-primary">
                        <ReceiptTextIcon className="size-[18px]" />
                    </span>
                </div>
            );
        case "tasks":
            return (
                <div className="relative h-[88px] w-[168px]">
                    <span className={back}><span className="size-4 rounded-[5px] border-[1.5px] border-muted-foreground/40" /><Lines widths={["w-16", "w-9"]} /></span>
                    <span className={front}>
                        <span className="grid size-4 place-items-center rounded-[5px] bg-primary text-primary-foreground"><CheckIcon className="size-3" strokeWidth={3} /></span>
                        <span className="grid gap-1.5"><span className={cn(bar, "w-20 bg-muted-foreground/25")} /><span className={cn(bar, "w-12")} /></span>
                    </span>
                </div>
            );
        case "time":
            return (
                <div className="relative h-[88px] w-[168px]">
                    <span className={back}><Lines widths={["w-14", "w-10"]} /><span className={cn(bar, "ml-auto w-6")} /></span>
                    <span className={front}>
                        <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-wr-soft text-primary"><ClockIcon className="size-4" /></span>
                        <Lines widths={["w-14", "w-9"]} />
                        <span className="ml-auto text-caption font-extrabold tabular-nums">0 h</span>
                    </span>
                </div>
            );
        case "expenses":
            return (
                <div className="relative h-[88px] w-[168px]">
                    {/* A till receipt, its foot torn along the dashes, behind the expense row it belongs to */}
                    <span className="absolute top-0 left-[22px] grid h-[74px] w-[58px] -rotate-6 content-start gap-1.5 rounded-t-[8px] border border-b-2 [border-bottom-style:dashed] bg-card px-2 pt-2.5">
                        <span className={cn(bar, "w-8 bg-muted-foreground/35")} />
                        <span className={cn(bar, "w-10")} />
                        <span className={cn(bar, "w-7")} />
                        <span className={cn(bar, "mt-1 ml-auto w-6 bg-muted-foreground/35")} />
                    </span>
                    <span className={cn(front, "left-4")}>
                        <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-wr-soft text-primary"><PaperclipIcon className="size-4" /></span>
                        <Lines widths={["w-14", "w-9"]} />
                        <span className="ml-auto text-caption font-extrabold tabular-nums">$0</span>
                    </span>
                </div>
            );
        case "deadlines":
            return (
                <div className="relative h-[88px] w-[168px]">
                    <span className={back}><span className="h-6 w-9 rounded-[7px] border bg-card" /><Lines widths={["w-14", "w-9"]} /></span>
                    <span className={front}>
                        <span className="grid h-7 w-11 shrink-0 place-items-center rounded-[8px] border bg-card text-caption font-bold tabular-nums">14d</span>
                        <Lines widths={["w-16", "w-10"]} />
                    </span>
                </div>
            );
        case "activity":
            return (
                <div className="relative grid h-[88px] w-[168px] content-center gap-2.5 pl-1">
                    {["w-24", "w-28", "w-20"].map((width, index) => (
                        <span key={width} className={cn("flex items-center gap-2", index === 0 ? "opacity-100" : index === 1 ? "opacity-70" : "opacity-40")}>
                            <span className={cn("size-3.5 rounded-[4px] border-[1.5px]", index === 0 ? "border-primary" : "border-muted-foreground/50")} />
                            <span className={cn(bar, width, index === 0 && "bg-muted-foreground/35")} />
                            <span className={cn(bar, "ml-auto mr-2 w-6")} />
                        </span>
                    ))}
                </div>
            );
        case "search":
            return (
                <div className="relative h-[88px] w-[168px]">
                    <span className={cn(back, "opacity-60")}><Lines widths={["w-16", "w-9"]} /></span>
                    <span className={cn(front, "opacity-80")}><Lines widths={["w-20", "w-12"]} /></span>
                    <span className="absolute top-6 left-[118px] grid size-10 place-items-center rounded-full border bg-card text-muted-foreground">
                        <SearchIcon className="size-[18px]" />
                    </span>
                </div>
            );
    }
}
