"use client";

import { useRef, useSyncExternalStore } from "react";
import { CircleCheckIcon, XIcon } from "lucide-react";
import { currentTranslateX, exitDuration, FLICK_VELOCITY, releaseVelocity, track, type Sample } from "@/lib/gesture";

/**
 * A small success toast for confirming an action whose result lands somewhere else on the page.
 * Call `toast()` from anywhere; `<Toaster />` is mounted once in the root layout.
 *
 * Toasts wait while the pointer is over them, close with a flick to the right, and when one
 * leaves the stack closes the gap smoothly instead of jumping.
 */

type ToastItem = { id: number; message: string; description?: string; leaving: boolean };

const DURATION_MS = 4000;
const EXIT_MS = 200;
const MAX_VISIBLE = 3;
const EMPTY: ToastItem[] = [];

let toasts: ToastItem[] = EMPTY;
let nextId = 0;
const listeners = new Set<() => void>();
// Time left per toast, so hovering can pause and resume the countdown
const timers = new Map<number, { timer?: number; remaining: number; startedAt: number }>();
let paused = false;

function setToasts(next: ToastItem[]) {
    toasts = next;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

function startTimer(id: number) {
    const entry = timers.get(id);
    if (!entry || paused) return;
    entry.startedAt = Date.now();
    entry.timer = window.setTimeout(() => dismiss(id), entry.remaining);
}

function pauseAll(pause: boolean) {
    if (paused === pause) return;
    paused = pause;
    timers.forEach((entry, id) => {
        if (pause) {
            window.clearTimeout(entry.timer);
            entry.remaining = Math.max(800, entry.remaining - (Date.now() - entry.startedAt));
        } else {
            startTimer(id);
        }
    });
}

export function toast(message: string, options: { description?: string } = {}) {
    const id = ++nextId;
    const next = [...toasts, { id, message, description: options.description, leaving: false }];
    setToasts(next);
    // Older toasts beyond the limit leave the way any toast does
    next.filter((item) => !item.leaving).slice(0, -MAX_VISIBLE).forEach((item) => dismiss(item.id));
    timers.set(id, { remaining: DURATION_MS, startedAt: Date.now() });
    startTimer(id);
}

function dismiss(id: number) {
    if (!toasts.some((item) => item.id === id && !item.leaving)) return;
    window.clearTimeout(timers.get(id)?.timer);
    timers.delete(id);
    setToasts(toasts.map((item) => (item.id === id ? { ...item, leaving: true } : item)));
    window.setTimeout(() => setToasts(toasts.filter((item) => item.id !== id)), EXIT_MS);
}

export function Toaster() {
    const items = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);

    return (
        <div
            role="status"
            aria-live="polite"
            onPointerEnter={() => pauseAll(true)}
            onPointerLeave={() => pauseAll(false)}
            className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col"
        >
            {items.map((item) => (
                // Collapses its own height on the way out, so the toasts above settle down smoothly
                <div
                    key={item.id}
                    className="grid transition-[grid-template-rows] duration-200 ease-arrive motion-reduce:transition-none"
                    style={{ gridTemplateRows: item.leaving ? "0fr" : "1fr" }}
                >
                    <div className={item.leaving ? "min-h-0 overflow-hidden" : "min-h-0"}>
                        <ToastCard item={item} />
                    </div>
                </div>
            ))}
        </div>
    );
}

function ToastCard({ item }: { item: ToastItem }) {
    const ref = useRef<HTMLDivElement>(null);
    const drag = useRef<{ x0: number; base: number; samples: Sample[]; dx: number } | null>(null);

    const place = (px: number, transition?: string) => {
        if (!ref.current) return;
        ref.current.style.transition = transition ?? "none";
        ref.current.style.translate = `${px}px 0`;
        ref.current.style.opacity = String(Math.max(0.3, 1 - Math.max(0, px) / 240));
    };

    return (
        <div
            ref={ref}
            data-state={item.leaving ? "closed" : "open"}
            onPointerDown={(event) => {
                if ((event.target as HTMLElement).closest("button") || item.leaving) return;
                // Caught mid-flight (springing back): hold it where it is and drag on from there
                const base = currentTranslateX(ref.current);
                place(base);
                drag.current = { x0: event.clientX, base, samples: [{ x: event.clientX, t: event.timeStamp }], dx: base };
                event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
                const state = drag.current;
                if (!state) return;
                const dx = state.base + event.clientX - state.x0;
                track(state.samples, event.clientX, event.timeStamp);
                // Right follows the finger; left meets a rubber band
                state.dx = dx >= 0 ? dx : -16 * (1 - Math.exp(dx / 50));
                place(state.dx);
            }}
            onPointerUp={(event) => {
                const state = drag.current;
                drag.current = null;
                if (!state) return;
                const velocity = releaseVelocity(state.samples, event.timeStamp);
                if (state.dx > 90 || (state.dx > 10 && velocity > FLICK_VELOCITY)) {
                    // Leaves at the finger's speed; within EXIT_MS, when the toast is removed
                    const ms = exitDuration(360 - state.dx, velocity, 100, EXIT_MS);
                    place(360, `translate ${ms}ms var(--ease-leave), opacity ${ms}ms`);
                    dismiss(item.id);
                } else {
                    place(0, "translate 320ms var(--ease-arrive), opacity 200ms");
                }
            }}
            onPointerCancel={() => {
                drag.current = null;
                place(0, "translate 320ms var(--ease-arrive), opacity 200ms");
            }}
            className="pointer-events-auto mt-2 flex touch-pan-y items-start gap-3 rounded-[var(--radius)] border border-border bg-popover px-4 py-3 font-sans text-popover-foreground shadow-[var(--c-shadow-md)] select-none [animation-fill-mode:forwards] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-3 data-[state=open]:duration-300 data-[state=open]:ease-arrive data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-right-6 data-[state=closed]:duration-200 data-[state=closed]:ease-leave"
        >
            <CircleCheckIcon className="animate-check mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-body font-medium">{item.message}</p>
                {item.description && <p className="text-meta text-muted-foreground">{item.description}</p>}
            </div>
            <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss"
                className="relative -mr-1 rounded-sm text-muted-foreground after:absolute after:-inset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
                <XIcon className="size-4" aria-hidden />
            </button>
        </div>
    );
}
