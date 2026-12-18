import * as React from "react"

import { cn } from "@/lib/utils"

// 16px on phones and touch screens (max-md, pointer-coarse): iOS Safari zooms into any field under 16px on focus
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "font-sans bg-input/20 dark:bg-input/30 border-input focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 h-(--control-h) rounded-[var(--radius)] border px-3 py-2 text-body max-md:text-field pointer-coarse:text-field transition-colors file:h-6 file:text-meta file:font-medium focus-visible:ring-2 aria-invalid:ring-2 file:text-foreground placeholder:text-muted-foreground w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

/**
 * A field made of an input plus fixed text inside its edge ("INV-", "€", "%"). The shell takes the
 * input's look: the same border, fill, focus ring, invalid state and colour transition, so it can't
 * be told apart from a plain Input. Put `inputShellControlClass` on the Input inside.
 */
const inputShellClass =
  "flex h-(--control-h) text-body max-md:text-field pointer-coarse:text-field min-w-0 items-center overflow-hidden rounded-[var(--radius)] border border-input bg-input/20 dark:bg-input/30 transition-colors has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring/30 has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-2 has-[input[aria-invalid=true]]:ring-destructive/20 dark:has-[input[aria-invalid=true]]:ring-destructive/40"

const inputShellControlClass =
  "h-full min-w-0 flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 aria-invalid:ring-0 dark:bg-transparent"

export { Input, inputShellClass, inputShellControlClass }
