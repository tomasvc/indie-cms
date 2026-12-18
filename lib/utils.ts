import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The type and radius ramps in globals.css. Without these, tailwind-merge reads `text-body`
// as a colour and drops it whenever a text colour follows it.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["caption", "meta", "body", "field", "title", "lead", "heading", "page", "hero", "display"],
      radius: ["mark", "chip", "badge", "control", "row", "card", "panel"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const hasEnvVars =
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY