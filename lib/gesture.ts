/**
 * Small helpers for the swipe-to-dismiss gestures (toast, side sheet).
 * Positions are in px along the swipe axis, times in ms (pointer event timeStamps).
 */

export type Sample = { x: number; t: number };

/** How far back release speed looks: long enough to smooth jitter, short enough to stay current. */
const WINDOW_MS = 100;
/** A finger that rested this long before lifting has no speed left. */
const STALE_MS = 60;

/** Speed at which a short swipe still counts as a flick, in px/ms. */
export const FLICK_VELOCITY = 0.2;

/** Records a pointer position, keeping only the last WINDOW_MS of history. */
export function track(samples: Sample[], x: number, t: number) {
    samples.push({ x, t });
    while (samples.length > 2 && t - samples[0].t > WINDOW_MS) samples.shift();
}

/** Speed over the recent window, in px/ms; zero when the finger paused before lifting. */
export function releaseVelocity(samples: Sample[], now: number): number {
    if (samples.length < 2) return 0;
    const first = samples[0];
    const last = samples[samples.length - 1];
    if (now - last.t > STALE_MS) return 0;
    const dt = last.t - first.t;
    return dt > 0 ? (last.x - first.x) / dt : 0;
}

/**
 * How long the exit should take so it carries on at the finger's speed instead of slowing
 * down after a fast flick: the distance left over the release speed, kept within bounds.
 */
export function exitDuration(remaining: number, velocity: number, min = 120, max = 260): number {
    const ms = Math.max(0, remaining) / Math.max(velocity, 0.5);
    return Math.round(Math.min(max, Math.max(min, ms)));
}

/** The element's on-screen x offset from its `translate` property, including any transition in flight. */
export function currentTranslateX(el: HTMLElement | null): number {
    if (!el) return 0;
    const value = getComputedStyle(el).translate;
    if (!value || value === "none") return 0;
    const x = parseFloat(value);
    return Number.isFinite(x) ? x : 0;
}
