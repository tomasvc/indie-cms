"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn("data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 bg-black/80 duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 z-50", className)}
      {...props}
    />
  )
}

type Drag = { x0: number; y0: number; lastX: number; lastT: number; velocity: number; offset: number; mode: "pending" | "drag" | "scroll" }

/**
 * Side sheets close with a swipe toward their edge on touch screens. A quick flick is enough
 * however short, a slow drag needs to cover about a third of the sheet, anything less springs
 * back. Pulling the other way meets growing resistance instead of moving freely.
 */
function useSwipeToClose(side: "top" | "right" | "bottom" | "left") {
  const ref = React.useRef<HTMLDivElement>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<Drag | null>(null)
  const justDragged = React.useRef(false)
  const horizontal = side === "left" || side === "right"
  const toward = side === "left" ? -1 : 1

  const setOffset = (px: number, transition?: string) => {
    const el = ref.current
    if (!el) return
    el.style.transition = transition ?? "none"
    el.style.translate = `${px}px 0`
  }

  const onPointerDown = (event: React.PointerEvent) => {
    if (!horizontal || event.pointerType === "mouse") return
    drag.current = { x0: event.clientX, y0: event.clientY, lastX: event.clientX, lastT: event.timeStamp, velocity: 0, offset: 0, mode: "pending" }
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const state = drag.current
    if (!state || state.mode === "scroll") return
    const dx = event.clientX - state.x0
    const dy = event.clientY - state.y0
    if (state.mode === "pending") {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        state.mode = "scroll"
        return
      }
      if (Math.abs(dx) < 10) return
      state.mode = "drag"
      ref.current?.setPointerCapture(event.pointerId)
    }
    const dt = Math.max(1, event.timeStamp - state.lastT)
    state.velocity = ((event.clientX - state.lastX) / dt) * toward
    state.lastX = event.clientX
    state.lastT = event.timeStamp
    const closing = dx * toward
    // Toward the edge it follows the finger; away from it, a rubber band that tops out near 24px
    const travel = closing >= 0 ? closing : -24 * (1 - Math.exp(closing / 60))
    state.offset = travel * toward
    setOffset(state.offset)
  }

  const onPointerUp = () => {
    const state = drag.current
    drag.current = null
    if (!state || state.mode !== "drag") return
    justDragged.current = true
    window.setTimeout(() => (justDragged.current = false), 0)
    const width = ref.current?.offsetWidth ?? 300
    const closing = state.offset * toward
    if (closing > width * 0.35 || (closing > 12 && state.velocity > 0.45)) {
      setOffset(width * toward, "translate 180ms var(--ease-leave)")
      window.setTimeout(() => closeRef.current?.click(), 170)
    } else {
      setOffset(0, "translate 320ms var(--ease-arrive)")
    }
  }

  return {
    ref,
    closeRef,
    handlers: horizontal
      ? {
          onPointerDown,
          onPointerMove,
          onPointerUp,
          onPointerCancel: onPointerUp,
          // A swipe that ends over a link must not also follow it
          onClickCapture: (event: React.MouseEvent) => {
            if (justDragged.current) event.preventDefault()
          },
        }
      : {},
  }
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  const swipe = useSwipeToClose(side)
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        ref={swipe.ref}
        {...swipe.handlers}
        data-slot="sheet-content"
        data-side={side}
        className={cn("font-sans bg-popover text-popover-foreground border border-border data-[state=open]:animate-in data-[state=closed]:animate-out data-[side=right]:data-[state=closed]:slide-out-to-right-10 data-[side=right]:data-[state=open]:slide-in-from-right-10 data-[side=left]:data-[state=closed]:slide-out-to-left-10 data-[side=left]:data-[state=open]:slide-in-from-left-10 data-[side=top]:data-[state=closed]:slide-out-to-top-10 data-[side=top]:data-[state=open]:slide-in-from-top-10 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[side=bottom]:data-[state=closed]:slide-out-to-bottom-10 data-[side=bottom]:data-[state=open]:slide-in-from-bottom-10 fixed z-50 flex flex-col bg-clip-padding text-body shadow-[var(--c-shadow-md)] transition duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm data-[side=left]:touch-pan-y data-[side=right]:touch-pan-y", className)}
        {...props}
      >
        {children}
        <SheetPrimitive.Close ref={swipe.closeRef} tabIndex={-1} aria-hidden className="sr-only" />
        {showCloseButton && (
          <SheetPrimitive.Close data-slot="sheet-close" asChild>
            <Button variant="ghost" className="absolute top-4 right-4" size="icon-sm">
              <XIcon
              />
              <span className="sr-only">Close</span>
            </Button>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("gap-1.5 p-6 flex flex-col", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("gap-2 p-6 mt-auto flex flex-col", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("font-sans text-foreground text-body font-medium", className)}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-muted-foreground font-sans text-body leading-relaxed", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
