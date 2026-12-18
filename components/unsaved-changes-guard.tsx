"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * Asks before leaving a form with unsaved changes. In-app links (the rail, Cancel, breadcrumbs)
 * are held while the form is dirty and the person chooses; closing the tab or reloading gets the
 * browser's own prompt. Programmatic navigation, such as the redirect after a save, is never held.
 */
export function UnsavedChangesGuard({ when, message = "Your changes to this form haven't been saved." }: {
    when: boolean;
    message?: string;
}) {
    const router = useRouter();
    const [pendingHref, setPendingHref] = useState<string | null>(null);
    const whenRef = useRef(when);
    whenRef.current = when;

    useEffect(() => {
        if (!when) return;
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [when]);

    useEffect(() => {
        // Capture phase on the document runs before React's own click handling, so the link's
        // navigation (and anything that reacts to the press, like the rail's pill) waits for the answer.
        const onClick = (event: MouseEvent) => {
            if (!whenRef.current || event.defaultPrevented || event.button !== 0) return;
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const anchor = (event.target as Element | null)?.closest?.("a[href]");
            if (!(anchor instanceof HTMLAnchorElement)) return;
            if (anchor.target && anchor.target !== "_self") return;
            if (anchor.hasAttribute("download")) return;
            const url = new URL(anchor.href, window.location.href);
            if (url.origin !== window.location.origin) return;
            if (url.pathname === window.location.pathname && url.search === window.location.search) return;
            event.preventDefault();
            event.stopPropagation();
            setPendingHref(url.pathname + url.search + url.hash);
        };
        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
    }, []);

    return (
        <AlertDialog open={pendingHref !== null} onOpenChange={(open) => !open && setPendingHref(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
                    <AlertDialogDescription>{message} If you leave now, they&apos;ll be lost.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Keep editing</AlertDialogCancel>
                    <AlertDialogAction
                        variant="destructive"
                        onClick={() => {
                            const href = pendingHref;
                            whenRef.current = false;
                            setPendingHref(null);
                            if (href) router.push(href);
                        }}
                    >
                        Discard changes
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
