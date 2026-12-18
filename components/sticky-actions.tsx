import { cn } from "@/lib/utils";

/**
 * A long form's actions, pinned to the bottom of the screen on phones so saving never means
 * scrolling back to the top. Put it last in the page; on wider screens it isn't rendered, and the
 * page header's actions (hide those on phones with `phoneHiddenClass`) carry the same buttons.
 * Reaches the window edges and clears the home indicator.
 */
export function StickyActions({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <div
            className={cn(
                "sticky bottom-0 z-10 -mx-4 -mb-4 flex gap-2 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur *:flex-1 sm:-mx-6 sm:-mb-6 sm:px-6 md:hidden print:hidden",
                className
            )}
        >
            {children}
        </div>
    );
}

/** For the page header's copy of the actions: on phones the sticky bar has them instead. */
export const phoneHiddenClass = "max-md:hidden";
