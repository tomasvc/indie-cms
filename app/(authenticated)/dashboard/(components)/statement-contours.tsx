"use client";

import { useState } from "react";
import { AuthShader } from "@/components/auth-shader";
import { cn } from "@/lib/utils";

/**
 * The sign-in contour map, held still behind the statement: one frame, no loop, so it brands the
 * dashboard's signature without moving next to the numbers. It sits in the top-right and fades out
 * before it reaches the amount. The shader reads its colours from these variables, re-pointed here
 * to the slab, seam and mint, so it matches the card in every palette and in dark mode.
 */
export function StatementContours() {
    const [ready, setReady] = useState(false);

    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
            <AuthShader
                variant="contours"
                still
                onReady={() => setReady(true)}
                className={cn(
                    "absolute inset-0 h-full w-full transition-opacity duration-700 ease-out motion-reduce:transition-none",
                    ready ? "opacity-45" : "opacity-0"
                )}
                style={{
                    "--auth-panel-bg": "var(--wr-statement)",
                    "--auth-accent-solid": "var(--wr-seam)",
                    "--auth-accent": "var(--wr-mint)",
                    maskImage: "radial-gradient(120% 95% at 100% 0%, #000 0%, rgb(0 0 0 / 0.55) 38%, transparent 68%)",
                    WebkitMaskImage: "radial-gradient(120% 95% at 100% 0%, #000 0%, rgb(0 0 0 / 0.55) 38%, transparent 68%)",
                } as React.CSSProperties}
            />
        </div>
    );
}
