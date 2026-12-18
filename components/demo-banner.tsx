"use client";

import { useState } from "react";
import { XIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { DemoResetButton } from "@/components/demo-reset-button";
import { userQuery } from "@/lib/queries/account";
import { DEMO_BANNER_COOKIE } from "@/lib/demo-banner";

/**
 * The demo notice above every page. It is always in the HTML but shown only when <html> carries
 * `data-demo-banner`, which a script sets before paint (lib/demo-banner.ts). So it is in the first
 * frame, and the page never jumps down when it appears.
 */
export function DemoBanner() {
    const [dismissed, setDismissed] = useState(false);
    const { data: user } = useQuery(userQuery);

    // Signing up turns the demo into a real account without a reload
    if (dismissed || (user && !user.is_anonymous)) return null;

    const dismiss = () => {
        document.cookie = `${DEMO_BANNER_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 2}; samesite=lax`;
        document.documentElement.removeAttribute("data-demo-banner");
        setDismissed(true);
    };

    return (
        <div className="demo-banner mb-5 items-center justify-between gap-3 rounded-card bg-wr-mist py-2.5 pr-2 pl-4 text-wr-statement dark:bg-wr-soft dark:text-foreground">
            <p className="text-body font-medium">
                This demo is yours for 24 hours. Anything you change stays in this browser until then.
            </p>
            <div className="flex shrink-0 items-center gap-1">
                <DemoResetButton variant="ghost" size="sm" />
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={dismiss}
                    aria-label="Dismiss demo banner"
                    className="size-9 text-primary hover:bg-primary/10 hover:text-primary"
                >
                    <XIcon className="size-4" aria-hidden />
                </Button>
            </div>
        </div>
    );
}
