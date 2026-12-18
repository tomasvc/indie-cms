"use client";

import { useId, useState } from "react";
import { RollingText } from "@/components/rolling-text";
import { capList } from "@/lib/money";
import { cn } from "@/lib/utils";

export type MoneyLine = { code: string; text: string };

/**
 * Amounts in several currencies, one per line: the first (the home currency) at full size, the rest
 * smaller. However many currencies there are, it takes at most `max` lines: past that the last line
 * is a "+ N more" button that unfolds the rest in place, so it works the same on touch.
 */
export function MoneyStack({ lines, max = 3, rolling, firstClassName, restClassName, moreClassName }: {
    lines: MoneyLine[];
    max?: number;
    /** Roll digits when an amount changes. */
    rolling?: boolean;
    firstClassName?: string;
    restClassName?: string;
    moreClassName?: string;
}) {
    const [open, setOpen] = useState(false);
    const id = useId();
    const { shown, hidden } = capList(lines, max);
    const line = (value: string) => (rolling ? <RollingText value={value} /> : value);
    const more = `+ ${hidden.length} more ${hidden.length === 1 ? "currency" : "currencies"}`;

    return (
        <>
            {/* Every line is always rendered; folded ones are invisible and take no height but still
                count toward the width, so opening the stack never widens it and shifts what sits beside it */}
            {lines.map(({ code, text }, index) => {
                const extra = index >= shown.length;
                const multi = lines.length > 1;
                return (
                    <span
                        key={code}
                        id={index === shown.length ? id : undefined}
                        className={cn(
                            "block [overflow-wrap:anywhere]",
                            index === 0 ? firstClassName : restClassName,
                            extra && (open ? "animate-enter" : "invisible mt-0! h-0 overflow-hidden")
                        )}
                    >
                        {index > 0 && <span className="mr-0.5 opacity-70" aria-hidden>+</span>}
                        {line(text)}
                        {/* The code tells currencies apart, unless the amount already spells it ("SEK 7,500") */}
                        {multi && !text.includes(code) && <span className="ml-1 text-[0.65em] font-semibold tracking-normal opacity-65">{code}</span>}
                    </span>
                );
            })}
            {hidden.length > 0 && (
                <button
                    type="button"
                    onClick={() => setOpen((value) => !value)}
                    aria-expanded={open}
                    aria-controls={id}
                    className={cn(
                        "relative mt-0.5 grid justify-items-start rounded-sm text-meta font-semibold underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                        "after:absolute after:-inset-x-1 after:-inset-y-2.5 after:content-['']",
                        moreClassName
                    )}
                >
                    {/* Both labels share one cell, so swapping them doesn't change the width */}
                    <span className={cn("col-start-1 row-start-1", open && "invisible")}>{more}</span>
                    <span className={cn("col-start-1 row-start-1", !open && "invisible")}>Show fewer</span>
                </button>
            )}
        </>
    );
}
