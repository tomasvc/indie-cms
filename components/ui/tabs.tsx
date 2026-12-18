"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Tabs as TabsPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "gap-2 group/tabs flex data-[state=vertical]:flex-col",
        "data-[state=horizontal]:flex-row",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "font-sans rounded-[var(--radius)] p-0 group-data-[state=horizontal]/tabs:h-11 data-[variant=line]:rounded-none data-[variant=line]:p-0 data-[variant=line]:h-auto data-[variant=line]:bg-transparent data-[variant=line]:gap-8 data-[variant=line]:justify-start group/tabs-list text-muted-foreground inline-flex w-fit items-center justify-center group-data-[state=vertical]/tabs:h-fit group-data-[state=vertical]/tabs:flex-col",
  {
    variants: {
      variant: {
        default: "bg-transparent gap-1",
        line: "gap-6 bg-transparent border-b border-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

type IndicatorBox = { x: number; y: number; w: number; h: number }

/**
 * One highlight that slides to the active tab (a pill, or the underline for `line`), so switching
 * reads as moving along the row rather than one tab switching off and another on. Until it has
 * measured, each trigger shows its own active style, so nothing flashes on first paint.
 */
function TabsList({
  className,
  variant = "default",
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [box, setBox] = React.useState<IndicatorBox | null>(null)
  const [animate, setAnimate] = React.useState(false)

  React.useLayoutEffect(() => {
    const list = ref.current
    if (!list) return
    const measure = () => {
      const active = list.querySelector<HTMLElement>('[data-slot="tabs-trigger"][data-state="active"]')
      setBox((current) => {
        if (!active) return null
        const next = { x: active.offsetLeft, y: active.offsetTop, w: active.offsetWidth, h: active.offsetHeight }
        return current && current.x === next.x && current.y === next.y && current.w === next.w && current.h === next.h ? current : next
      })
    }
    measure()
    const mutations = new MutationObserver(measure)
    mutations.observe(list, { attributes: true, subtree: true, attributeFilter: ["data-state"] })
    const resize = new ResizeObserver(measure)
    resize.observe(list)
    list.querySelectorAll('[data-slot="tabs-trigger"]').forEach((trigger) => resize.observe(trigger))
    return () => {
      mutations.disconnect()
      resize.disconnect()
    }
  }, [])

  // Place the highlight without motion first, then let later moves glide
  React.useEffect(() => {
    if (!box || animate) return
    const frame = requestAnimationFrame(() => setAnimate(true))
    return () => cancelAnimationFrame(frame)
  }, [box, animate])

  const line = variant === "line"
  return (
    <TabsPrimitive.List
      ref={ref}
      data-slot="tabs-list"
      data-variant={variant}
      data-indicator={box ? "ready" : undefined}
      className={cn(tabsListVariants({ variant }), "relative", className)}
      {...props}
    >
      {box && (
        <span
          aria-hidden
          data-slot="tabs-indicator"
          className={cn(
            "pointer-events-none absolute top-0 left-0",
            line ? "h-0.5 rounded-full bg-primary" : "rounded-[var(--radius)] bg-card",
            animate && "transition-[transform,width,height] duration-300 ease-arrive motion-reduce:transition-none"
          )}
          style={{
            transform: `translate(${box.x}px, ${line ? box.y + box.h - 2 : box.y}px)`,
            width: box.w,
            height: line ? undefined : box.h,
          }}
        />
      )}
      {children}
    </TabsPrimitive.List>
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "font-sans gap-1.5 rounded-[var(--radius)] border border-transparent px-3.5 py-2.5 text-body font-semibold group-data-vertical/tabs:py-[calc(--spacing(1.25))] [&_svg:not([class*='size-'])]:size-3.5 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:outline-ring text-muted-foreground hover:text-foreground transition-colors duration-150 group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start focus-visible:ring-[3px] focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap",
        "group-data-[state=vertical]/tabs-list:bg-transparent group-data-[state=vertical]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[state=vertical]/tabs-list:data-[state=active]:border-transparent dark:group-data-[state=vertical]/tabs-list:data-[state=active]:bg-transparent",
        "data-[state=active]:bg-card data-[state=active]:text-foreground group-data-[indicator=ready]/tabs-list:data-[state=active]:bg-transparent group-data-[indicator=ready]/tabs-list:after:hidden",
        "group-data-[state=vertical]/tabs-list:data-[state=active]:shadow-none group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none",
        "after:bg-foreground after:absolute after:opacity-0 after:transition-opacity after:h-px after:rounded-none after:content-['']",
        "group-data-[state=horizontal]/tabs:after:left-0 group-data-[state=horizontal]/tabs:after:right-0 group-data-[state=horizontal]/tabs:after:bottom-0",
        "group-data-[state=vertical]/tabs:after:inset-y-0 group-data-[state=vertical]/tabs:after:-right-1 group-data-[state=vertical]/tabs:after:w-0.5",
        "group-data-[state=vertical]/tabs-list:data-[state=active]:after:opacity-100",
        "group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100",
        "group-data-[variant=line]/tabs-list:data-[state=active]:after:bg-primary",
        "group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent group-data-[variant=line]/tabs-list:data-[state=active]:text-primary group-data-[variant=line]/tabs-list:dark:data-[state=active]:bg-transparent group-data-[variant=line]/tabs-list:dark:data-[state=active]:border-transparent",
        "group-data-[variant=line]/tabs-list:flex-none group-data-[variant=line]/tabs-list:px-0.5 group-data-[variant=line]/tabs-list:after:h-0.5 group-data-[variant=line]/tabs-list:after:rounded-full group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:pb-3 group-data-[variant=line]/tabs-list:pt-0 group-data-[variant=line]/tabs-list:after:bottom-0 group-data-[variant=line]/tabs-list:after:left-0 group-data-[variant=line]/tabs-list:after:right-0 group-data-[variant=line]/tabs-list:after:w-full",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("font-sans text-body leading-relaxed flex-1 outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
