import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "font-sans h-6 gap-1.5 rounded-full border border-transparent px-2.5 py-0.5 text-caption font-semibold transition-[color,background-color,border-color,box-shadow] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&>svg]:size-2.5! inline-flex items-center justify-center w-fit whitespace-nowrap shrink-0 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive overflow-hidden group/badge",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive: "bg-wr-warn text-wr-late [a]:hover:bg-wr-warn/80 focus-visible:ring-destructive/20",
        outline: "border-border text-foreground bg-card [a]:hover:bg-muted",
        ghost: "border-border text-muted-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        // Status hues: one meaning each, used the same way on every screen. Workroom has no blue:
        // "info" (sent, proposal, in progress) is a neutral well, so green keeps meaning done or healthy
        success: "bg-wr-soft text-primary [a]:hover:bg-wr-soft/80",
        info: "bg-wr-tile text-foreground [a]:hover:bg-muted",
        warning: "bg-warning/14 text-warning [a]:hover:bg-warning/22",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
