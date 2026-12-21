"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { currentTranslateX, exitDuration, FLICK_VELOCITY, releaseVelocity, track, type Sample } from "@/lib/gesture"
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
      className={cn("data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:duration-[320ms] data-[state=open]:ease-arrive data-[state=closed]:duration-[220ms] data-[state=closed]:ease-leave bg-black/80 supports-backdrop-filter:backdrop-blur-xs fixed inset-0 z-50", className)}
      {...props}
    />
  )
}

type Drag = { x0: number; y0: number; base: number; samples: Sample[]; offset: number; mode: "pending" | "drag" | "scroll" }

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
  const closing = React.useRef(false)
  const horizontal = side === "left" || side === "right"
  const toward = side === "left" ? -1 : 1

  const setOffset = (px: number, transition?: string) => {
    const el = ref.current
    if (!el) return
    el.style.transition = transition ?? "none"
    el.style.translate = `${px}px 0`
  }

  const onPointerDown = (event: React.PointerEvent) => {
    if (!horizontal || event.pointerType === "mouse" || closing.current) return
    // Caught mid-flight (springing back): hold it where it is and drag on from there
    const base = currentTranslateX(ref.current)
    if (base !== 0) setOffset(base)
    drag.current = { x0: event.clientX, y0: event.clientY, base, samples: [{ x: event.clientX * toward, t: event.timeStamp }], offset: base, mode: "pending" }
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
    track(state.samples, event.clientX * toward, event.timeStamp)
    const pulled = state.base * toward + dx * toward
    // Toward the edge it follows the finger; away from it, a rubber band that tops out near 24px
    const travel = pulled >= 0 ? pulled : -24 * (1 - Math.exp(pulled / 60))
    state.offset = travel * toward
    setOffset(state.offset)
  }

  const onPointerUp = (event: React.PointerEvent) => {
    const state = drag.current
    drag.current = null
    if (!state) return
    if (state.mode !== "drag") {
      // A tap or scroll that caught it mid-flight lets it finish settling
      if (state.base !== 0) setOffset(0, "translate 320ms var(--ease-arrive)")
      return
    }
    justDragged.current = true
    window.setTimeout(() => (justDragged.current = false), 0)
    const width = ref.current?.offsetWidth ?? 300
    const pulled = state.offset * toward
    const velocity = releaseVelocity(state.samples, event.timeStamp)
    if (pulled > width * 0.35 || (pulled > 12 && velocity > FLICK_VELOCITY)) {
      // Leaves at the finger's speed, so a fast flick doesn't slow down once let go
      const ms = exitDuration(width - pulled, velocity, 120, 260)
      closing.current = true
      setOffset(width * toward, `translate ${ms}ms var(--ease-leave)`)
      window.setTimeout(() => {
        closing.current = false
        if (ref.current) ref.current.dataset.swiped = ""
        closeRef.current?.click()
      }, ms - 10)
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
        className={cn("font-sans bg-popover text-popover-foreground border border-border data-[state=open]:animate-in data-[state=closed]:animate-out data-[side=right]:data-[state=closed]:slide-out-to-right data-[side=right]:data-[state=open]:slide-in-from-right data-[side=left]:data-[state=closed]:slide-out-to-left data-[side=left]:data-[state=open]:slide-in-from-left data-[side=top]:data-[state=closed]:slide-out-to-top data-[side=top]:data-[state=open]:slide-in-from-top data-[side=bottom]:data-[state=closed]:slide-out-to-bottom data-[side=bottom]:data-[state=open]:slide-in-from-bottom fixed z-50 flex flex-col bg-clip-padding text-body shadow-[var(--c-shadow-md)] data-[state=open]:duration-[320ms] data-[state=open]:ease-drawer data-[state=closed]:duration-[220ms] data-[state=closed]:ease-leave data-swiped:animate-none! data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm data-[side=left]:touch-pan-y data-[side=right]:touch-pan-y", className)}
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
