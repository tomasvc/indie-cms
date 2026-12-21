/**
 * Project colours are stored as OKLCH. People still paste hex from brand guides, so hex is accepted
 * and converted; whatever comes in is saved in one form, `oklch(L C H)`.
 */

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklch([r, g, b]: number[]): [number, number, number] {
    const [R, G, B] = [r, g, b].map((v) => toLinear(v / 255));
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const H = (Math.atan2(bb, a) * 180) / Math.PI;
    return [L, Math.hypot(a, bb), H < 0 ? H + 360 : H];
}

/** sRGB channels before rounding to 8 bits, clamped to the gamut. */
export function oklchToRgb([L, C, H]: [number, number, number]): number[] {
    const a = C * Math.cos((H * Math.PI) / 180);
    const b = C * Math.sin((H * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ].map((v) => Math.min(1, Math.max(0, toGamma(v))) * 255);
}

const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)));

/**
 * The shortest `oklch()` that renders as exactly this hex: every channel lands within 0.3 of its
 * 8-bit value, clear of the halfway point, so no browser rounds it to a neighbouring colour.
 */
export function hexToOklch(hex: string): string {
    let digits = hex.replace(/^#/, "");
    if (digits.length === 3) digits = [...digits].map((d) => d + d).join("");
    const rgb = [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
    const [L, C, H] = rgbToOklch(rgb);
    const matches = (lch: [number, number, number]) => oklchToRgb(lch).every((v, i) => Math.abs(v - rgb[i]) <= 0.3);

    if (rgb[0] === rgb[1] && rgb[1] === rgb[2]) {
        for (let dp = 3; dp <= 6; dp++) if (matches([Number(L.toFixed(dp)), 0, 0])) return `oklch(${trim(L, dp)} 0 0)`;
    }
    for (let dp = 3; dp <= 7; dp++) {
        for (let hueDp = 0; hueDp <= 3; hueDp++) {
            const lch: [number, number, number] = [Number(L.toFixed(dp)), Number(C.toFixed(dp)), Number(H.toFixed(hueDp))];
            if (matches(lch)) return `oklch(${trim(L, dp)} ${trim(C, dp)} ${trim(H, hueDp)})`;
        }
    }
    return `oklch(${trim(L, 4)} ${trim(C, 4)} ${trim(H, 2)})`;
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const NUMBER = String.raw`(\d+(?:\.\d+)?|\.\d+)`;
const OKLCH = new RegExp(String.raw`^oklch\(\s*${NUMBER}(%?)\s+${NUMBER}\s+${NUMBER}(?:deg)?\s*\)$`, "i");

/**
 * A typed colour, as the `oklch(L C H)` that's saved, or null when it isn't a colour we take.
 * Accepts `#2f6b55`, `#2f6`, `oklch(0.481 0.073 167)` and `oklch(48.1% 0.073 167deg)`.
 */
export function normalizeColour(input: string): string | null {
    const value = input.trim();
    if (HEX.test(value)) return hexToOklch(value);

    const match = OKLCH.exec(value);
    if (!match) return null;
    const [, l, percent, c, h] = match;
    const L = percent ? Number(l) / 100 : Number(l);
    const C = Number(c);
    const H = Number(h);
    if (L > 1 || C > 0.5 || H > 360) return null;
    return `oklch(${trim(L, 4)} ${trim(C, 4)} ${trim(H % 360, 2)})`;
}

/** The numbers in a saved `oklch(L C H)`, or null when the string isn't one. */
export function parseOklch(value: string): [number, number, number] | null {
    const normal = normalizeColour(value);
    const match = normal && /^oklch\((\S+) (\S+) (\S+)\)$/.exec(normal);
    return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

/** An OKLCH colour as the nearest `#rrggbb`, clamped to sRGB. */
export function oklchToHex(lch: [number, number, number]): string {
    return "#" + oklchToRgb(lch).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}

/**
 * The depth every project mark is drawn at (`.project-mark` in app/styles/components.css): one
 * lightness and a chroma cap, so white initials stay readable on any hue. Keep the two in step.
 */
export const MARK_LIGHTNESS = 0.47;
export const MARK_MAX_CHROMA = 0.085;

/** A saved colour as the mark will actually show it. */
export function markColour(value: string): [number, number, number] | null {
    const lch = parseOklch(value);
    return lch && [MARK_LIGHTNESS, Math.min(lch[1], MARK_MAX_CHROMA), lch[2]];
}
