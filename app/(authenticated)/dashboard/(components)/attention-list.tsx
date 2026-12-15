"use client";

import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";

/** Shows the most urgent rows and folds the rest, so the list never pushes the money figures off-screen. */
export function AttentionList({ rows, visible = 4 }: { rows: React.ReactNode[]; visible?: number }) {
    const [expanded, setExpanded] = useState(false);
    const hidden = rows.length - visible;
    const shown = expanded || hidden <= 0 ? rows : rows.slice(0, visible);

    return (
        <>
            <ul className="divide-y">{shown}</ul>
            {hidden > 0 && (
                <button
                    type="button"
                    onClick={() => setExpanded((value) => !value)}
                    aria-expanded={expanded}
                    className="mb-2 flex min-h-11 w-full items-center justify-center gap-1.5 border-t text-[14px] font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
                >
                    {expanded ? "Show less" : `Show ${hidden} more`}
                    <ChevronDownIcon className={`size-4 transition-transform duration-200 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} aria-hidden />
                </button>
            )}
        </>
    );
}
