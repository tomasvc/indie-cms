"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { EASE_ARRIVE, prefersReducedMotion } from "@/lib/motion";

/**
 * How far each screen sits from signing in. Going deeper, the form slides out to the left as the
 * next one slides in from the right; a step back runs the other way. The screens read as places
 * beside each other. The slab lives in the layout and stays still; only this column moves.
 */
const DEPTH: Record<string, number> = {
    "/auth/login": 0,
    "/auth/sign-up": 1,
    "/auth/forgot-password": 1,
    "/auth/update-password": 2,
    "/auth/error": 2,
};

/** Fainter than an invoice opening (28px), since the slab beside it stays still. */
const GLIDE_PX = 16;

/** A slow screen shouldn't hold the page frozen in the transition's snapshot. */
const ARRIVAL_TIMEOUT_MS = 1000;

const isForward = (from: string, to: string) => (DEPTH[to] ?? 1) >= (DEPTH[from] ?? 1);

/** The screen shown before this one. It outlives the template, which mounts per screen. */
let previousPath: string | null = null;

/** Set while a view transition carries the navigation: it moves both forms, so the glide-in stands down. */
let resolveArrival: (() => void) | null = null;

export default function AuthTemplate({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const router = useRouter();
    const ref = useRef<HTMLDivElement>(null);

    // A layout effect, not a mount-time choice: a screen visited before is kept hidden and shown
    // again rather than remounted, and its effects run again when it shows.
    useLayoutEffect(() => {
        const from = previousPath;
        previousPath = pathname;

        if (resolveArrival) {
            resolveArrival();
            return;
        }

        // Without a view transition (the browser's back and forward, or no support) only the new form
        // moves. Arriving from outside (a fresh load, an email link) has no direction, and the slab's
        // headline is moving then.
        if (from === null || from === pathname || !ref.current) return;
        const start = prefersReducedMotion()
            ? { opacity: 0 }
            : { opacity: 0, transform: `translateX(${isForward(from, pathname) ? GLIDE_PX : -GLIDE_PX}px)` };
        ref.current.animate([start, { opacity: 1, transform: "none" }], { duration: 320, easing: EASE_ARRIVE });
    }, [pathname]);

    // A link to another auth screen runs inside a view transition, so the outgoing form can leave
    // while the next arrives. Next's Link sees the prevented click and stands down.
    const handleClickCapture = (event: React.MouseEvent) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (!document.startViewTransition) return;
        const anchor = (event.target as Element).closest("a[href]");
        if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== "_self")) return;
        const url = new URL(anchor.href);
        if (url.origin !== window.location.origin || !(url.pathname in DEPTH) || url.pathname === pathname) return;

        event.preventDefault();
        const root = document.documentElement;
        root.dataset.authGlide = isForward(pathname, url.pathname) ? "forward" : "back";

        const transition = document.startViewTransition(
            () =>
                new Promise<void>((resolve) => {
                    const arrive = () => {
                        resolveArrival = null;
                        resolve();
                    };
                    resolveArrival = arrive;
                    setTimeout(arrive, ARRIVAL_TIMEOUT_MS);
                    router.push(url.pathname + url.search + url.hash);
                }),
        );
        transition.finished.finally(() => {
            delete root.dataset.authGlide;
        });
    };

    return (
        <div ref={ref} onClickCapture={handleClickCapture} className="flex min-w-0 flex-1 flex-col [view-transition-name:auth-form]">
            {children}
        </div>
    );
}
