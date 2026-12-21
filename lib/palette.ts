export type PaletteId = "damson" | "forest" | "riso" | "bookbinder" | "proof" | "saltmarsh";

export interface PaletteOption {
  id: PaletteId;
  label: string;
  /** Preview swatches: statement slab, primary accent, and action highlight. */
  swatches: readonly [string, string, string];
}

export const DEFAULT_PALETTE: PaletteId = "damson";
export const PALETTE_STORAGE_KEY = "workroom-palette";

export const PALETTES: readonly PaletteOption[] = [
  { id: "damson", label: "Damson", swatches: ["oklch(0.29 0.055 350)", "oklch(0.47 0.09 350)", "oklch(0.92 0.16 118)"] },
  { id: "forest", label: "Forest", swatches: ["oklch(0.277 0.037 178)", "oklch(0.435 0.079 170.6)", "oklch(0.939 0.145 121.3)"] },
  { id: "riso", label: "Riso", swatches: ["oklch(0.33 0.137 268.7)", "oklch(0.4487 0.1825 267.6)", "oklch(0.756 0.182 347)"] },
  { id: "bookbinder", label: "Bookbinder", swatches: ["oklch(0.303 0.0404 211)", "oklch(0.451 0.07 209.9)", "oklch(0.834 0.141 85.4)"] },
  { id: "proof", label: "Proof", swatches: ["oklch(0.178 0 0)", "oklch(0.47 0.006 107)", "oklch(0.83 0.077 223.1)"] },
  { id: "saltmarsh", label: "Saltmarsh", swatches: ["oklch(0.291 0.029 235)", "oklch(0.4447 0.0554 234)", "oklch(0.883 0.132 95.6)"] },
] as const;

const VALID_IDS = new Set<string>(PALETTES.map((p) => p.id));

export function isPaletteId(value: string | null | undefined): value is PaletteId {
  return typeof value === "string" && VALID_IDS.has(value);
}

/**
 * Runs in <head> before first paint so the saved palette is active on the first frame
 * without flashing the default palette.
 */
export const PALETTE_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem("${PALETTE_STORAGE_KEY}");if(p&&p!=="${DEFAULT_PALETTE}"&&/^(forest|riso|bookbinder|proof|saltmarsh)$/.test(p)){document.documentElement.dataset.palette=p}}catch(e){}})()`;
