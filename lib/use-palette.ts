"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  DEFAULT_PALETTE,
  PALETTE_STORAGE_KEY,
  isPaletteId,
  type PaletteId,
} from "./palette";

const PALETTE_EVENT = "workroom-palette-change";

function applyPaletteToDom(palette: PaletteId) {
  if (typeof document === "undefined") return;
  if (palette === DEFAULT_PALETTE) {
    delete document.documentElement.dataset.palette;
  } else {
    document.documentElement.dataset.palette = palette;
  }
}

function readPalette(): PaletteId {
  if (typeof document === "undefined") return DEFAULT_PALETTE;
  const attr = document.documentElement.dataset.palette;
  if (isPaletteId(attr)) return attr;
  try {
    const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
    if (isPaletteId(stored)) return stored;
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
  return DEFAULT_PALETTE;
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === PALETTE_STORAGE_KEY) {
      applyPaletteToDom(isPaletteId(e.newValue) ? e.newValue : DEFAULT_PALETTE);
      callback();
    }
  };
  window.addEventListener(PALETTE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(PALETTE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function usePalette() {
  const palette = useSyncExternalStore(subscribe, readPalette, () => DEFAULT_PALETTE);

  const setPalette = useCallback((next: string) => {
    const resolved: PaletteId = isPaletteId(next) ? next : DEFAULT_PALETTE;
    applyPaletteToDom(resolved);
    try {
      if (resolved === DEFAULT_PALETTE) {
        localStorage.removeItem(PALETTE_STORAGE_KEY);
      } else {
        localStorage.setItem(PALETTE_STORAGE_KEY, resolved);
      }
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(PALETTE_EVENT));
  }, []);

  return { palette, setPalette };
}
