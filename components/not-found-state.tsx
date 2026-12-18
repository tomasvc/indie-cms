import type React from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { headerActionClass, pageTitleClass } from "@/components/workroom";
import { cn } from "@/lib/utils";

/**
 * What a missing page says: what isn't here, the likely reason, and the one place to go next.
 * Left-aligned like every other page title, so it reads as part of the app rather than an error screen.
 */
export function NotFoundState({ eyebrow = "Not found", title, reason, href, linkLabel, className }: {
    /** The state, above the title. A page that exists but can't be used here names why instead. */
    eyebrow?: string;
    /** A node so a code like INV-2408 can be kept on one line. */
    title: React.ReactNode;
    reason: string;
    /** Where to go instead. Omit on public pages, where the visitor has nowhere in the app to go. */
    href?: string;
    linkLabel?: string;
    className?: string;
}) {
    return (
        <section className={cn("animate-enter flex max-w-xl flex-col items-start gap-3 py-10 @4xl/page:py-16", className)} aria-labelledby="not-found-title">
            <p className="text-meta font-semibold text-muted-foreground">{eyebrow}</p>
            <h1 id="not-found-title" className={pageTitleClass}>{title}</h1>
            <p className="text-title leading-relaxed font-medium text-muted-foreground">{reason}</p>
            {href && linkLabel && (
                <Button asChild className={cn(headerActionClass, "mt-3")}>
                    <Link href={href}><ArrowLeftIcon aria-hidden />{linkLabel}</Link>
                </Button>
            )}
        </section>
    );
}
