import assert from "node:assert/strict";
import { hexToOklch, markColour, normalizeColour, oklchToHex, oklchToRgb, parseOklch } from "./colour.ts";

const back = (oklch: string) => {
    const [L, C, H] = oklch.slice(6, -1).split(" ").map(Number);
    return oklchToRgb([L, C, H]).map(Math.round);
};

// Known values
assert.equal(hexToOklch("#ffffff"), "oklch(1 0 0)");
assert.equal(hexToOklch("#000"), "oklch(0 0 0)");

// Every project swatch converts and renders as the same hex
for (const hex of ["#2f6b55", "#2b6e72", "#3e5f8a", "#545a92", "#6e4f86", "#5c6b2e", "#7a6a35", "#4a5552", "#7c3aed", "#ffff00"]) {
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    assert.deepEqual(back(hexToOklch(hex)), rgb, hex);
}

// Typed input
assert.equal(normalizeColour("#2F6B55"), hexToOklch("#2f6b55"));
assert.equal(normalizeColour("  oklch(0.481 0.073 167)  "), "oklch(0.481 0.073 167)");
assert.equal(normalizeColour("OKLCH(48.1% 0.073 167deg)"), "oklch(0.481 0.073 167)");
assert.equal(normalizeColour("oklch(0.5 0.1 360)"), "oklch(0.5 0.1 0)");
assert.equal(normalizeColour("oklch(1.2 0.1 120)"), null);
assert.equal(normalizeColour("rgb(1, 2, 3)"), null);
assert.equal(normalizeColour("#12345"), null);
assert.equal(normalizeColour(""), null);

// Reading a saved colour back, and how a mark draws it
assert.deepEqual(parseOklch("oklch(0.48 0.07 167)"), [0.48, 0.07, 167]);
assert.deepEqual(parseOklch("#2f6b55"), parseOklch(hexToOklch("#2f6b55")));
assert.equal(parseOklch("not a colour"), null);
assert.deepEqual(markColour("oklch(0.9 0.3 20)"), [0.47, 0.085, 20]);
assert.equal(oklchToHex(parseOklch(hexToOklch("#2f6b55"))!), "#2f6b55");
