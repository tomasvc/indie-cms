"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ChevronDownIcon } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Shows the most urgent rows and folds the rest, so the list never pushes the money figures off-screen.
 * Show more unrolls the folded rows below the visible ones and Show less rolls them back up, rather
 * than the list jumping between lengths. The folded rows mount on the first Show more, and at most
 * `limit` rows show in all: a long-neglected account can have hundreds, which belong on their own pages.
 */
export function AttentionList({ rows, visible = 4, limit = 20 }: { rows: React.ReactNode[]; visible?: number; limit?: number }) {
    const id = useId();
    const [expanded, setExpanded] = useState(false);
    const [mounted, setMounted] = useState(false);
    // Clipped while it unrolls or rolls up; once open it stops clipping, so focus rings show in full
    const [settled, setSettled] = useState(false);
    const folded = rows.slice(visible, limit);
    const unlisted = rows.length - Math.max(visible, limit);

    if (folded.length === 0) return <ul className="stagger divide-y">{rows}</ul>;

    function toggle() {
        const next = !expanded;
        // Without motion there is no transition to wait for
        setSettled(next && prefersReducedMotion());
        if (mounted) return setExpanded(next);
        // First open: mount the rows folded, then unroll them on the next frame so the transition runs
        setMounted(true);
        requestAnimationFrame(() => requestAnimationFrame(() => setExpanded(true)));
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
                    <div
                        id={id}
                        className={cn(
                            "border-t transition-opacity motion-reduce:transition-none",
                            expanded ? "opacity-100 duration-300 ease-arrive" : "opacity-0 duration-200 ease-leave"
                        )}
                    >
                        {mounted && <ul className="divide-y">{folded}</ul>}
                        {mounted && unlisted > 0 && (
                            <p className="border-t py-3 text-meta font-medium text-muted-foreground">
                                {new Intl.NumberFormat().format(unlisted)} more not listed here.{" "}
                                <Link href="/invoices" className="font-semibold text-foreground underline underline-offset-4">Invoices</Link>
                                {" and "}
                                <Link href="/projects" className="font-semibold text-foreground underline underline-offset-4">Projects</Link>
                                {" have them all."}
                            </p>
                        )}
                    </div>
                </div>
            </div>
            <button
                type="button"
                onClick={toggle}
                aria-expanded={expanded}
                aria-controls={id}
                className="-mb-2 flex min-h-11 w-full grow items-center justify-center gap-1.5 border-t text-body font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
            >
                {expanded ? "Show less" : `Show ${folded.length} more`}
                <ChevronDownIcon className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", expanded && "rotate-180")} aria-hidden />
            </button>
        </>
    );
}
