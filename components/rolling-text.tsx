import { cn } from "@/lib/utils";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/**
 * Text whose digits roll to their new value when it changes, so an update made elsewhere on the page
 * (a payment recorded further down) is noticed. Nothing moves on first render.
 * Expects tabular figures from the parent so each digit column keeps its width.
 */
export function RollingText({ value, className }: { value: string; className?: string }) {
    const chars = [...value];

    return (
        <span className={cn("inline-flex", className)}>
            <span className="sr-only">{value}</span>
            <span className="inline-flex" aria-hidden>
                {chars.map((char, index) => {
                    // Keyed from the right, so units stay units when the number gains or loses a digit
                    const key = chars.length - index;
                    return /\d/.test(char)
                        ? <Digit key={key} digit={Number(char)} />
                        : <span key={key} className="whitespace-pre">{char}</span>;
                })}
            </span>
        </span>
    );
}

// One digit row: the line height rounded down to a whole pixel. With a fractional line height (22.5px)
// odd digits would shift by half pixels and render a hair lower than a 0, which doesn't shift at all.
const ROW = "h-[round(down,1lh,1px)]";

function Digit({ digit }: { digit: number }) {
    return (
        <span className={cn("inline-block overflow-hidden", ROW)}>
            <span
                className="flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                style={{ transform: `translateY(${-digit * 10}%)` }}
            >
                {DIGITS.map((d) => <span key={d} className={cn("shrink-0", ROW)}>{d}</span>)}
            </span>
        </span>
    );
}
