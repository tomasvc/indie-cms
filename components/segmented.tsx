"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type Box = { x: number; y: number; w: number; h: number };

export type SegmentOption<T extends string> = { value: T; label: React.ReactNode };

/**
 * The one control for switching a view or filtering a list: a row of toggle buttons with a highlight
 * that slides to the chosen one, like the view switcher's tabs. Page sections use underline tabs instead.
 * `surface` picks the highlight: white on the page's sage ground, the tile tone inside a white panel.
 */
export function Segmented<T extends string>({
    label,
    value,
    onChange,
    options,
    surface = "page",
    className,
}: {
    /** Names the group for screen readers, e.g. "Show invoices". */
    label: string;
    value: T;
    onChange: (value: T) => void;
    options: SegmentOption<T>[];
    surface?: "page" | "panel";
    className?: string;
}) {
    const ref = React.useRef<HTMLDivElement>(null);
    const [box, setBox] = React.useState<Box | null>(null);
    const [animate, setAnimate] = React.useState(false);

    React.useLayoutEffect(() => {
        const group = ref.current;
        if (!group) return;
        const measure = () => {
            const active = group.querySelector<HTMLElement>('[aria-pressed="true"]');
            setBox((current) => {
                if (!active) return null;
                const next = { x: active.offsetLeft, y: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight };
                return current && current.x === next.x && current.y === next.y && current.w === next.w && current.h === next.h ? current : next;
            });
        };
        measure();
        const mutations = new MutationObserver(measure);
        mutations.observe(group, { attributes: true, subtree: true, attributeFilter: ["aria-pressed"] });
        const resize = new ResizeObserver(measure);
        resize.observe(group);
        group.querySelectorAll("button").forEach((button) => resize.observe(button));
        return () => {
            mutations.disconnect();
            resize.disconnect();
        };
    }, [options.length]);

    // Place the highlight without motion first, then let later moves glide
    React.useEffect(() => {
        if (!box || animate) return;
        const frame = requestAnimationFrame(() => setAnimate(true));
        return () => cancelAnimationFrame(frame);
    }, [box, animate]);

    const fill = surface === "panel" ? "bg-wr-tile" : "bg-card";

    return (
        <div ref={ref} role="group" aria-label={label} className={cn("relative flex gap-1", className)}>
            {box && (
                <span
                    aria-hidden
                    className={cn(
                        "pointer-events-none absolute top-0 left-0 rounded-control",
                        fill,
                        animate && "transition-[transform,width,height] duration-300 ease-arrive motion-reduce:transition-none"
                    )}
                    style={{ transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h }}
                />
            )}
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={value === option.value}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        "relative inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control px-3.5 max-sm:px-3 text-body font-semibold whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-pressed:text-foreground",
                        // Until the highlight has measured, the chosen button carries its own fill
                        !box && value === option.value && fill
                    )}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

/** The count beside a segment or tab label: a plain numeral. Lime is kept for counts that ask for action. */
export function SegmentCount({ children }: { children: React.ReactNode }) {
    return <span className="text-meta font-bold text-muted-foreground tabular-nums">{children}</span>;
}
