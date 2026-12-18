import { cn } from "@/lib/utils";

/**
 * A status in words with a small dot. Colour is kept for meaning, not for telling statuses apart:
 * forest for work that is going, rust for late, and neutral for everything else.
 */
export function StatusLabel({ label, tone = "neutral", className }: {
    label: string;
    tone?: "going" | "late" | "neutral" | "quiet";
    className?: string;
}) {
    return (
        <span
            className={cn(
                // Plain inline text, so in a meta line the hairline before it sits on its baseline
                "inline font-semibold whitespace-nowrap",
                tone === "going" && "text-primary",
                tone === "late" && "text-wr-late",
                tone === "neutral" && "text-foreground",
                tone === "quiet" && "text-muted-foreground",
                className
            )}
        >
            {/* Centred on the capitals: raised by half the cap height, less half its own 6px */}
            <span className={cn("mr-1.5 inline-block size-1.5 rounded-full align-[calc(0.5cap-3px)]", tone === "neutral" ? "bg-muted-foreground" : "bg-current")} aria-hidden />
            {label}
        </span>
    );
}
