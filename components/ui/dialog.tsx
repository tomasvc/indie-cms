"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { XIcon } from "lucide-react"
import { exitDuration, FLICK_VELOCITY, releaseVelocity, track, type Sample } from "@/lib/gesture"

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn("data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 bg-black/80 duration-200 data-[state=closed]:duration-150 ease-arrive supports-backdrop-filter:backdrop-blur-xs fixed inset-0 isolate z-50", className)}
      {...props}
    />
  )
}

/** Below this width dialogs are bottom sheets (matches the phone layout and `max-md:`). */
const PHONE_QUERY = "(max-width: 767.98px)"
const isPhone = () => typeof window !== "undefined" && window.matchMedia(PHONE_QUERY).matches

type Drag = { y0: number; x0: number; base: number; samples: Sample[]; offset: number; mode: "pending" | "drag" }

/**
 * On phones a dialog is a sheet from the bottom edge: dragging its grabber or header down closes it.
 * A quick flick is enough however short, a slow drag needs to cover about a third of the sheet,
 * anything less springs back. Pulling up meets growing resistance. Only from the header, so the
 * form below scrolls normally. If something has been typed or chosen, a swipe that would close it
 * springs back and asks first (`onUnsaved`), as iOS sheets do.
 */
function useDragToClose(onUnsaved: () => void) {
  const ref = React.useRef<HTMLDivElement | null>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<Drag | null>(null)
  const closing = React.useRef(false)
  const dirty = React.useRef(false)
  const watched = React.useRef<HTMLElement | null>(null)

  const setOffset = (px: number, transition?: string) => {
    const el = ref.current
    if (!el) return
    el.style.transition = transition ?? "none"
    el.style.translate = `0 ${px}px`
  }

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === "mouse" || closing.current || !isPhone()) return
    const target = event.target as HTMLElement
    if (!target.closest("[data-dialog-grabber], [data-slot=dialog-header]") || target.closest("button, a, input, textarea, select")) return
    // Caught mid-flight (springing back): hold it where it is and drag on from there
    const value = ref.current ? getComputedStyle(ref.current).translate : "none"
    const base = value && value !== "none" ? parseFloat(value.split(" ")[1] ?? "0") || 0 : 0
    if (base !== 0) setOffset(base)
    drag.current = { y0: event.clientY, x0: event.clientX, base, samples: [{ x: event.clientY, t: event.timeStamp }], offset: base, mode: "pending" }
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const state = drag.current
    if (!state) return
    const dy = event.clientY - state.y0
    const dx = event.clientX - state.x0
    if (state.mode === "pending") {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        drag.current = null
        if (state.base !== 0) setOffset(0, "translate 320ms var(--ease-arrive)")
        return
      }
      if (Math.abs(dy) < 10) return
      state.mode = "drag"
      ref.current?.setPointerCapture(event.pointerId)
    }
    track(state.samples, event.clientY, event.timeStamp)
    const pulled = state.base + dy
    // Down it follows the finger; up, a rubber band that tops out near 24px
    state.offset = pulled >= 0 ? pulled : -24 * (1 - Math.exp(pulled / 60))
    setOffset(state.offset)
  }

  const onPointerUp = (event: React.PointerEvent) => {
    const state = drag.current
    drag.current = null
    if (!state) return
    if (state.mode !== "drag") {
      if (state.base !== 0) setOffset(0, "translate 320ms var(--ease-arrive)")
      return
    }
    const el = ref.current
    const height = el?.offsetHeight ?? 600
    const velocity = releaseVelocity(state.samples, event.timeStamp)
    if (state.offset > height * 0.35 || (state.offset > 12 && velocity > FLICK_VELOCITY)) {
      if (dirty.current) {
        setOffset(0, "translate 320ms var(--ease-arrive)")
        onUnsaved()
        return
      }
      // Leaves at the finger's speed, so a fast flick doesn't slow down once let go
      const ms = exitDuration(height - state.offset, velocity, 120, 260)
      closing.current = true
      setOffset(height, `translate ${ms}ms var(--ease-leave)`)
      window.setTimeout(() => {
        closing.current = false
        if (el) el.dataset.swiped = ""
        closeRef.current?.click()
        // A dialog that refuses to close (e.g. while saving) comes back up
        window.setTimeout(() => {
          if (el?.isConnected && el.dataset.state === "open") {
            delete el.dataset.swiped
            setOffset(0, "translate 320ms var(--ease-arrive)")
          }
        }, 60)
      }, ms - 10)
    } else {
      setOffset(0, "translate 320ms var(--ease-arrive)")
    }
  }

  /** Called when the sheet's element appears (each opening): anything typed, picked or ticked inside from then on counts as a change worth asking about. */
  const watchEdits = (el: HTMLElement) => {
    // A new element means a new opening; the same one re-attached (a ref callback re-run) keeps what was typed
    if (el !== watched.current) dirty.current = false
    watched.current = el
    const mark = (event: Event) => {
      if ((event.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]")) dirty.current = true
    }
    el.addEventListener("input", mark)
    el.addEventListener("change", mark)
    return () => {
      el.removeEventListener("input", mark)
      el.removeEventListener("change", mark)
    }
  }

  return { ref, closeRef, watchEdits, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } }
}

/**
 * Keeps a phone sheet above the on-screen keyboard. iOS Safari overlays the keyboard without
 * shrinking the layout viewport, so a sheet pinned to the bottom would sit behind it: the sheet
 * follows the visual viewport instead, and the focused field stays in view.
 */
function followKeyboard(el: HTMLElement) {
  const vv = window.visualViewport
  if (!vv) return () => {}
  const update = () => {
    const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
    el.style.setProperty("--dialog-kb", `${Math.round(inset)}px`)
    el.style.setProperty("--dialog-vh", `${Math.round(vv.height)}px`)
    const focused = document.activeElement
    if (inset > 0 && focused instanceof HTMLElement && el.contains(focused) && focused.matches("input, textarea, select")) {
      focused.scrollIntoView({ block: "nearest" })
    }
  }
  update()
  vv.addEventListener("resize", update)
  vv.addEventListener("scroll", update)
  return () => {
    vv.removeEventListener("resize", update)
    vv.removeEventListener("scroll", update)
  }
}

/**
 * Centred on wider screens. On phones a sheet from the bottom edge: full width, header (title and
 * close) and footer (the actions) held in place while the form between them scrolls, opening without
 * the keyboard so the whole form shows first.
 */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  ref: forwardedRef,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) {
  const [askDiscard, setAskDiscard] = React.useState(false)
  const sheet = useDragToClose(() => setAskDiscard(true))
  // DialogContent stays mounted while closed; its element comes and goes with each opening
  const detach = React.useRef<(() => void) | null>(null)
  const setRef = React.useCallback((node: HTMLDivElement | null) => {
    sheet.ref.current = node
    detach.current?.()
    detach.current = null
    if (node) {
      const stopWatching = sheet.watchEdits(node)
      const stopFollowing = followKeyboard(node)
      detach.current = () => {
        stopWatching()
        stopFollowing()
      }
    }
    if (typeof forwardedRef === "function") forwardedRef(node)
    else if (forwardedRef) forwardedRef.current = node
  // eslint-disable-next-line react-hooks/exhaustive-deps -- sheet's refs and helpers are stable in effect
  }, [forwardedRef])

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={setRef}
        {...sheet.handlers}
        data-slot="dialog-content"
        className={cn(
          "font-sans bg-popover text-popover-foreground border border-border shadow-[var(--c-shadow-md)] text-body fixed z-50 flex flex-col overflow-hidden outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-swiped:animate-none!",
          // Wider screens: centred, fading and scaling in
          "md:top-1/2 md:left-1/2 md:w-full md:max-h-[calc(100dvh-2rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-[calc(var(--radius)*1.4)] md:duration-200 md:data-[state=closed]:duration-150 md:ease-arrive md:data-[state=closed]:fade-out-0 md:data-[state=open]:fade-in-0 md:data-[state=closed]:zoom-out-95 md:data-[state=open]:zoom-in-95 max-w-[calc(100%-2rem)] sm:max-w-sm",
          // Phones: a sheet from the bottom edge, above the keyboard when it's open
          "max-md:inset-x-0 max-md:bottom-[var(--dialog-kb,0px)] max-md:max-w-none! max-md:max-h-[calc(var(--dialog-vh,100dvh)-0.75rem)] max-md:rounded-t-panel max-md:border-x-0 max-md:border-b-0 max-md:data-[state=open]:slide-in-from-bottom max-md:data-[state=closed]:slide-out-to-bottom max-md:data-[state=open]:duration-[320ms] max-md:data-[state=open]:ease-drawer max-md:data-[state=closed]:duration-[220ms] max-md:data-[state=closed]:ease-leave",
          className
        )}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event)
          if (event.defaultPrevented || !isPhone()) return
          // On a phone, focusing the first field would raise the keyboard over half the form before it's been seen
          event.preventDefault()
          sheet.ref.current?.focus({ preventScroll: true })
        }}
        {...props}
      >
        <div data-dialog-grabber aria-hidden className="absolute top-0 left-1/2 z-20 flex h-6 w-24 -translate-x-1/2 touch-none items-center justify-center md:hidden">
          <span className="h-1 w-9 rounded-full bg-muted-foreground/30" />
        </div>
        <div
          data-slot="dialog-body"
          className="grid min-h-0 gap-4 overflow-x-hidden overflow-y-auto overscroll-contain p-5 max-md:touch-pan-y max-md:touch-pinch-zoom max-md:overscroll-none max-md:pt-6 max-md:pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        >
          {children}
        </div>
        <DialogPrimitive.Close ref={sheet.closeRef} tabIndex={-1} aria-hidden className="sr-only" />
        <AlertDialog open={askDiscard} onOpenChange={setAskDiscard}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Discard changes?</AlertDialogTitle>
              <AlertDialogDescription>What you&apos;ve entered here hasn&apos;t been saved. If you close it now, it&apos;ll be lost.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep editing</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  setAskDiscard(false)
                  // After the alert has let go of focus, close the sheet the ordinary way (it slides down)
                  requestAnimationFrame(() => sheet.closeRef.current?.click())
                }}
              >
                Discard changes
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {showCloseButton && (
          <DialogPrimitive.Close data-slot="dialog-close" asChild>
            <Button variant="ghost" className="absolute top-2 right-2 z-20 max-md:top-3 max-md:right-3" size="icon-sm">
              <XIcon
              />
              <span className="sr-only">Close</span>
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "gap-1 flex flex-col",
        // Phones: held at the top while the form scrolls (offsets count from inside the body's padding,
        // hence -top-6), and the handle for dragging the sheet down
        "max-md:sticky max-md:-top-6 max-md:z-10 max-md:-mx-5 max-md:-mt-6 max-md:bg-popover max-md:px-5 max-md:pt-6 max-md:pr-14 max-md:pb-3 max-md:touch-none",
        className
      )}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        // Phones: the actions stay under the thumb while the form scrolls, side by side to keep the bar short
        "max-md:sticky max-md:bottom-[calc(-1*max(1.25rem,env(safe-area-inset-bottom)))] max-md:z-10 max-md:flex-row max-md:flex-wrap max-md:*:flex-1 max-md:-mx-5 max-md:mb-[calc(-1*max(1.25rem,env(safe-area-inset-bottom)))] max-md:border-t max-md:bg-popover max-md:px-5 max-md:pt-3 max-md:pb-[max(1.25rem,env(safe-area-inset-bottom))]",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("font-sans text-lead font-semibold", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground font-sans text-body leading-relaxed *:[a]:hover:text-foreground *:[a]:underline *:[a]:underline-offset-3", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
