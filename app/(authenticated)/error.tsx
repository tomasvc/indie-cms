"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { headerActionClass, pageTitleClass } from "@/components/workroom";

/** Plain and left-aligned like a not-found page: what happened, then a retry and a way out. */
export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <section className="animate-enter flex max-w-xl flex-col items-start gap-3 py-10 @4xl/page:py-16" aria-labelledby="error-title">
            <p className="text-meta font-semibold text-muted-foreground">Error</p>
            <h1 id="error-title" className={pageTitleClass}>This page didn&apos;t load</h1>
            <p className="text-title leading-relaxed font-medium text-muted-foreground">
                Nothing you saved is lost. Try again, or go back to the dashboard and come back to it in a moment.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" className={headerActionClass} onClick={() => reset()}>
                    Try again
                </Button>
                <Button asChild variant="outline" className={headerActionClass}>
                    <Link href="/dashboard">Go to the dashboard</Link>
                </Button>
            </div>
        </section>
    );
}
