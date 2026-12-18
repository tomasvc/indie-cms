import { initials } from "@/components/workroom";
import { cn } from "@/lib/utils";

/** The project's own colour, so it is recognised on its page and in every list.
 * 56px on the project's own page; lists pass a smaller size. */
export function ProjectMark({ title, color, className }: { title: string; color?: string | null; className?: string }) {
    const valid = color && /^#[0-9a-f]{6}$/i.test(color) ? color : null;
    return (
        <span
            aria-hidden
            className={cn(
                "grid size-14 shrink-0 place-items-center self-start rounded-card text-lead font-extrabold tracking-[-0.02em]",
                valid ? "project-mark text-white" : "bg-primary text-primary-foreground",
                className,
            )}
            // `.project-mark` (globals.css) brings any colour to the palette's depth, so white initials stay readable
            style={valid ? ({ "--mark": valid } as React.CSSProperties) : undefined}
        >
            {initials(title)}
        </span>
    );
}
