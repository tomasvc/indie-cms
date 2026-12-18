import { flushSync } from "react-dom";

/** The arrival curve, for animations started from script. Matches `--ease-arrive` in globals.css. */
export const EASE_ARRIVE = "cubic-bezier(0.22, 1, 0.36, 1)";

export function prefersReducedMotion() {
    return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type ViewTransitionDocument = Document & {
    startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/**
 * Runs a state change inside a view transition, so elements with a `view-transition-name` morph
 * from their old place and size to the new one instead of jumping. Without browser support, or
 * with reduced motion, the update simply runs.
 */
export function withViewTransition(update: () => void) {
    const doc = document as ViewTransitionDocument;
    if (!doc.startViewTransition || prefersReducedMotion()) {
        update();
        return;
    }
    doc.startViewTransition(() => flushSync(update));
}
