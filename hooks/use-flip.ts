"use client";

import { useLayoutEffect, useRef } from "react";
import { EASE_ARRIVE, prefersReducedMotion } from "@/lib/motion";

type Point = { x: number; y: number };

/**
 * Animates a list's items from where they were to where they are now when the list is reordered
 * or filtered (FLIP), so a task that moves to the bottom or a row that closes a gap is seen
 * travelling rather than jumping. Mark each item with `data-flip="<stable key>"` inside the element
 * the returned ref is attached to (directly, or within groups, as a project's tasks are by milestone).
 *
 * Only runs when the set or order of keys changes, so resizing or a refetch that changes nothing
 * never animates. Interruptible: a move started mid-flight continues from where the item is.
 */
export function useFlip<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    const positions = useRef<Map<string, Point>>(new Map());
    const signature = useRef<string | null>(null);

    useLayoutEffect(() => {
        const container = ref.current;
        if (!container) return;
        if (getComputedStyle(container).position === "static") container.style.position = "relative";

        const items = Array.from(container.querySelectorAll<HTMLElement>("[data-flip]"));
        const keys = items.map((item) => item.dataset.flip ?? "");
        const nextSignature = keys.join("|");
        const previous = positions.current;
        const next = new Map<string, Point>();
        // Layout positions (offsetTop/Left ignore transforms), so in-flight animations don't skew them
        items.forEach((item, index) => next.set(keys[index], { x: item.offsetLeft, y: item.offsetTop }));

        const changed = signature.current !== null && signature.current !== nextSignature;
        signature.current = nextSignature;
        positions.current = next;
        if (!changed || prefersReducedMotion()) return;

        items.forEach((item, index) => {
            const before = previous.get(keys[index]);
            const after = next.get(keys[index])!;
            if (!before) {
                // A newcomer fades in where it landed, unless it already has its own entrance
                if (item.getAnimations().length === 0) {
                    item.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 80, easing: EASE_ARRIVE, fill: "backwards" });
                }
                return;
            }
            // Where the item is on screen right now, including any move still in flight
            const current = new DOMMatrixReadOnly(getComputedStyle(item).transform === "none" ? undefined : getComputedStyle(item).transform);
            const dx = before.x + current.m41 - after.x;
            const dy = before.y + current.m42 - after.y;
            item.getAnimations().forEach((animation) => {
                if ((animation as Animation & { id: string }).id === "flip") animation.cancel();
            });
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
            const animation = item.animate(
                [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
                { duration: 340, easing: EASE_ARRIVE },
            );
            animation.id = "flip";
        });
    });

    return ref;
}
