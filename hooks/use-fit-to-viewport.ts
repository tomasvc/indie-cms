"use client";

import { useEffect, useState } from "react";

/**
 * Caps an element's height so its bottom stays `gap` px above the bottom of the window, from
 * wherever its top is on screen right now. Meant for a sticky column whose content scrolls inside
 * it: before the page scrolls, the column starts lower down and must be shorter; once it sticks, it
 * can grow to the full window. Only applies while the element is `position: sticky`, so a layout
 * that unsticks it (phones) gets its natural height back.
 *
 * Re-measures on scroll, on resize, and when anything above it changes height. Returns a callback
 * ref, so it attaches whenever the element mounts (after a loading state, say).
 */
export function useFitToViewport<T extends HTMLElement>(gap = 24) {
    const [element, setElement] = useState<T | null>(null);

    useEffect(() => {
        if (!element) return;
        let frame = 0;

        const fit = () => {
            frame = 0;
            if (getComputedStyle(element).position !== "sticky") {
                element.style.maxHeight = "";
                return;
            }
            // Never shorter than its sticky offset allows, never past the bottom of the window
            const top = Math.max(element.getBoundingClientRect().top, parseFloat(getComputedStyle(element).top) || 0);
            element.style.maxHeight = `${Math.max(window.innerHeight - top - gap, 0)}px`;
        };
        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(fit);
        };

        fit();
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
        // Content above it changing height (a header unfolding) moves its top without a scroll
        const observer = new ResizeObserver(schedule);
        observer.observe(document.body);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
            observer.disconnect();
        };
    }, [element, gap]);

    return setElement;
}
