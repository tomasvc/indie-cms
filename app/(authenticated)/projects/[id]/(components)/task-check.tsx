"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon } from "lucide-react";
import { EASE_ARRIVE, prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The 24px tick box that leads a task row, with a 44px hit area. It answers a press at once: the
 * box squashes and shows the new state before the save comes back, and falls back if the save
 * fails. A tick ticked here draws itself in; ticks already done when the page loads simply show.
 */
export function TaskCheck({ title, done, onToggle }: {
    title: string;
    done: boolean;
    /** Saves the new state; resolves to false if it didn't save. */
    onToggle: (next: boolean) => Promise<boolean> | void;
}) {
    const pressed = useRef(false);
    const [optimistic, setOptimistic] = useState<boolean | null>(null);
    // The saved state has caught up. Rapid presses can land out of step, so only a save that
    // matches what's shown clears it; anything else waits for the save of the last press.
    useEffect(() => setOptimistic((value) => (value === done ? null : value)), [done]);
    const shown = optimistic ?? done;

    return (
        <button
            type="button"
            onClick={(event) => {
                pressed.current = true;
                if (!prefersReducedMotion()) {
                    event.currentTarget.animate(
                        [{ scale: "1" }, { scale: "0.84", offset: 0.35 }, { scale: "1.08", offset: 0.7 }, { scale: "1" }],
                        { duration: 280, easing: EASE_ARRIVE },
                    );
                }
                const next = !shown;
                setOptimistic(next);
                Promise.resolve(onToggle(next)).then((ok) => {
                    if (ok === false) setOptimistic(null);
                });
            }}
            // A checkbox with a steady name: "Guidelines PDF, checkbox, checked" is said once, never contradicted
            role="checkbox"
            aria-checked={shown}
            aria-label={title}
            className={cn(
                "relative grid size-6 shrink-0 place-items-center rounded-chip border-[1.5px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none",
                "after:absolute after:-inset-2.5 after:content-['']",
                shown ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground hover:border-foreground",
            )}
        >
            {shown && <CheckIcon className={cn("size-[15px]", pressed.current && "animate-check")} strokeWidth={3} aria-hidden />}
        </button>
    );
}

// The status a task had before it was ticked off, so unticking it puts it back where it was
// (In progress stays In progress) rather than always to To do. Kept for the session.
const openStatusBefore = new Map<string, "todo" | "in_progress">();

/** The status to save for a tick (done) or an untick (back to how it was before the tick). */
export function tickStatus(task: { id: string; status: string }, done: boolean): "done" | "todo" | "in_progress" {
    if (done) {
        if (task.status === "todo" || task.status === "in_progress") openStatusBefore.set(task.id, task.status);
        return "done";
    }
    return openStatusBefore.get(task.id) ?? "todo";
}
