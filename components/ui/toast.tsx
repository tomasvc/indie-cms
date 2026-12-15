"use client";

import { useSyncExternalStore } from "react";
import { CircleCheckIcon, XIcon } from "lucide-react";

/**
 * A small success toast for confirming an action whose result lands somewhere else on the page.
 * Call `toast()` from anywhere; `<Toaster />` is mounted once in the root layout.
 */

type ToastItem = { id: number; message: string; description?: string; leaving: boolean };

const DURATION_MS = 4000;
const EXIT_MS = 150;
const MAX_VISIBLE = 3;
const EMPTY: ToastItem[] = [];

let toasts: ToastItem[] = EMPTY;
let nextId = 0;
const listeners = new Set<() => void>();

function setToasts(next: ToastItem[]) {
    toasts = next;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function toast(message: string, options: { description?: string } = {}) {
    const id = ++nextId;
    setToasts([...toasts, { id, message, description: options.description, leaving: false }].slice(-MAX_VISIBLE));
    setTimeout(() => dismiss(id), DURATION_MS);
}

function dismiss(id: number) {
    if (!toasts.some((item) => item.id === id && !item.leaving)) return;
    setToasts(toasts.map((item) => (item.id === id ? { ...item, leaving: true } : item)));
    setTimeout(() => setToasts(toasts.filter((item) => item.id !== id)), EXIT_MS);
}

export function Toaster() {
    const items = useSyncExternalStore(subscribe, () => toasts, () => EMPTY);

    return (
        <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2"
        >
            {items.map((item) => (
                <div
                    key={item.id}
                    data-state={item.leaving ? "closed" : "open"}
                    className="pointer-events-auto flex items-start gap-3 rounded-[var(--radius)] border border-border bg-popover px-4 py-3 font-sans text-popover-foreground shadow-[var(--c-shadow-md)] duration-150 [animation-fill-mode:forwards] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
                >
                    <CircleCheckIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="text-[14px] font-medium">{item.message}</p>
                        {item.description && <p className="text-[13px] text-muted-foreground">{item.description}</p>}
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
            ))}
        </div>
    );
}
