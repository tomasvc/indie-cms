"use client";

import { Fragment, useEffect, useState } from "react";

/** A little longer than the dialogs' 150ms closing animation. */
const EXIT_MS = 200;

/**
 * For a dialog that is mounted only while it is wanted (`{editing && <Dialog open …/>}`): keeps it in
 * the tree until its closing animation has played, so it closes the way it opened.
 *
 * `value` is what the dialog is for: `true`, a record, a mode. While closing, the dialog still gets
 * the last one, so its content never changes or empties mid-animation. Each opening starts a fresh
 * instance, so forms begin from their defaults again.
 */
export function DialogExit<T>({ value, children }: {
    value: T | null | undefined | false;
    children: (value: T, open: boolean) => React.ReactNode;
}) {
    const open = value !== null && value !== undefined && value !== false;
    const [kept, setKept] = useState<{ value: T; session: number } | null>(open ? { value: value as T, session: 0 } : null);

    // Opening, or switching to another record: show it, as a new instance
    if (open && kept?.value !== value) setKept({ value: value as T, session: (kept?.session ?? 0) + 1 });

    useEffect(() => {
        if (open || !kept) return;
        const timer = window.setTimeout(() => setKept(null), EXIT_MS);
        return () => window.clearTimeout(timer);
    }, [open, kept]);

    if (!kept) return null;
    return <Fragment key={kept.session}>{children(kept.value, open)}</Fragment>;
}
