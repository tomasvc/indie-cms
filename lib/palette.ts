export type PaletteId = "workroom" | "drafting" | "atelier" | "ledger" | "monolith";

export interface PaletteOption {
  id: PaletteId;
  label: string;
  /** Preview swatches: statement slab, primary accent, and action highlight. */
  swatches: readonly [string, string, string];
}

export const DEFAULT_PALETTE: PaletteId = "workroom";
export const PALETTE_STORAGE_KEY = "workroom-palette";

export const PALETTES: readonly PaletteOption[] = [
  { id: "workroom", label: "Workroom", swatches: ["#112e28", "#125f4b", "#dcfa87"] },
  { id: "drafting", label: "Drafting Room", swatches: ["#121f36", "#1d4d8f", "#ffd452"] },
  { id: "atelier", label: "Atelier", swatches: ["#261e18", "#556b2f", "#e4f26b"] },
  { id: "ledger", label: "Ledger", swatches: ["#241430", "#693680", "#ffb978"] },
  { id: "monolith", label: "Monolith", swatches: ["#181818", "#0f6b6e", "#f5e95c"] },
] as const;

const VALID_IDS = new Set<string>(PALETTES.map((p) => p.id));

export function isPaletteId(value: string | null | undefined): value is PaletteId {
  return typeof value === "string" && VALID_IDS.has(value);
}

/**
 * Runs in <head> before first paint so the saved palette is active on the first frame
 * without flashing the default palette.
 */
export const PALETTE_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem("${PALETTE_STORAGE_KEY}");if(p&&p!=="${DEFAULT_PALETTE}"&&/^(drafting|atelier|ledger|monolith)$/.test(p)){document.documentElement.dataset.palette=p}}catch(e){}})()`;
