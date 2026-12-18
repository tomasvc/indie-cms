"use client";

import { useId, useState } from "react";
import { ChevronDownIcon } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Shows the most urgent rows and folds the rest, so the list never pushes the money figures off-screen.
 * The folded rows stay mounted: Show more unrolls them below the visible ones and Show less rolls
 * them back up, rather than the list jumping between lengths.
 */
export function AttentionList({ rows, visible = 4 }: { rows: React.ReactNode[]; visible?: number }) {
    const id = useId();
    const [expanded, setExpanded] = useState(false);
    // Clipped while it unrolls or rolls up; once open it stops clipping, so focus rings show in full
    const [settled, setSettled] = useState(false);
    const hidden = rows.length - visible;

    if (hidden <= 0) return <ul className="stagger divide-y">{rows}</ul>;

    function toggle() {
        setExpanded(!expanded);
        // Without motion there is no transition to wait for
        setSettled(!expanded && prefersReducedMotion());
    }

    return (
        <>
            <ul className="stagger divide-y">{rows.slice(0, visible)}</ul>
            <div
                className="grid transition-[grid-template-rows] duration-300 ease-arrive motion-reduce:transition-none"
                style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
                onTransitionEnd={(event) => event.target === event.currentTarget && setSettled(expanded)}
                inert={!expanded}
            >
                <div className={cn("min-h-0", !(expanded && settled) && "overflow-hidden")}>
                    <ul
                        id={id}
                        className={cn(
                            "divide-y border-t transition-opacity motion-reduce:transition-none",
                            expanded ? "opacity-100 duration-300 ease-arrive" : "opacity-0 duration-200 ease-leave"
                        )}
                    >
                        {rows.slice(visible)}
                    </ul>
                </div>
            </div>
            <button
                type="button"
                onClick={toggle}
                aria-expanded={expanded}
                aria-controls={id}
                className="-mb-2 flex min-h-11 w-full items-center justify-center gap-1.5 border-t text-body font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
            >
                {expanded ? "Show less" : `Show ${hidden} more`}
                <ChevronDownIcon className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", expanded && "rotate-180")} aria-hidden />
            </button>
        </>
    );
}
