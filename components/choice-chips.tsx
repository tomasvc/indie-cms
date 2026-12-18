"use client";

import * as React from "react";
import { RadioGroup } from "radix-ui";
import { cn } from "@/lib/utils";

export type Choice<T extends string> = { value: T; label: React.ReactNode };

/**
 * Picking one of a few answers in a form (billing type, status, priority). A real radio group:
 * Tab lands on the chosen chip and the arrow keys move between them. The chosen chip is filled
 * Workroom Green; the rest are outline chips.
 */
export function ChoiceChips<T extends string>({ label, labelledBy, value, onChange, options, invalid, className }: {
    /** Names the group when no visible label is linked with `labelledBy`. */
    label?: string;
    labelledBy?: string;
    value: T | undefined;
    onChange: (value: T) => void;
    options: Choice<T>[];
    invalid?: boolean;
    className?: string;
}) {
    return (
        <RadioGroup.Root
            aria-label={labelledBy ? undefined : label}
            aria-labelledby={labelledBy}
            aria-invalid={invalid || undefined}
            value={value ?? ""}
            onValueChange={(next) => onChange(next as T)}
            orientation="horizontal"
            loop
            className={cn("flex flex-wrap gap-2", className)}
        >
            {options.map((option) => (
                <RadioGroup.Item
                    key={option.value}
                    value={option.value}
                    className={cn(
                        "inline-flex h-10 items-center gap-2 rounded-control border bg-card px-3.5 text-body font-semibold whitespace-nowrap transition-colors duration-150 outline-none",
                        "hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                        "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:hover:bg-primary/90"
                    )}
                >
                    {option.label}
                </RadioGroup.Item>
            ))}
        </RadioGroup.Root>
    );
}
