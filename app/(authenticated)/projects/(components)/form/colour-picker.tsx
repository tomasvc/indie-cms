"use client";

import { useId, useState } from "react";
import { Slider } from "radix-ui";
import { Input } from "@/components/ui/input";
import { ProjectMark } from "@/components/project-mark";
import { MARK_LIGHTNESS, MARK_MAX_CHROMA, markColour, normalizeColour, oklchToHex } from "@/lib/colour";

const HEX = /^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const at = (c: number, h: number) => `oklch(${MARK_LIGHTNESS} ${c} ${h})`;
const round = (n: number, digits: number) => Number(n.toFixed(digits));

/** Hues every 30°, at the depth marks are drawn, so the track shows exactly what each stop gives. */
const hueTrack = `linear-gradient(to right, ${Array.from({ length: 13 }, (_, i) => at(MARK_MAX_CHROMA, i * 30)).join(", ")})`;

/** Rust means late, so a red or orange project reads like a warning in lists. */
const looksLate = (c: number, h: number) => c > 0.03 && h >= 10 && h <= 70;

/**
 * A custom project colour, picked the way it will show: every mark is drawn at one depth so white
 * initials stay readable, so only the hue and how muted it is are free. A hex from a brand guide
 * can still be pasted, and is saved as OKLCH like the rest.
 */
export function ColourPicker({
    id,
    value,
    title,
    onChange,
}: {
    id: string;
    value: string;
    /** The project's title, for the initials on the preview. */
    title: string;
    onChange: (value: string) => void;
}) {
    const ids = useId();
    const [L, C, H] = markColour(value) ?? [MARK_LIGHTNESS, MARK_MAX_CHROMA, 167];
    // While typing, the field keeps the person's text; otherwise it shows the hex being drawn
    const [hexDraft, setHexDraft] = useState<string | null>(null);
    const shownHex = oklchToHex([L, C, H]);

    const setHue = ([hue]: number[]) => onChange(at(round(C, 3), round(hue, 0)));
    const setIntensity = ([chroma]: number[]) => onChange(at(round(chroma, 3), round(H, 0)));

    function typeHex(text: string) {
        setHexDraft(text);
        const trimmed = text.trim();
        if (!HEX.test(trimmed)) return;
        const colour = normalizeColour(trimmed.startsWith("#") ? trimmed : `#${trimmed}`);
        if (colour) onChange(colour);
    }

    const draftInvalid = hexDraft !== null && hexDraft.trim() !== "" && !HEX.test(hexDraft.trim());

    return (
        <div id={id} className="grid max-w-md grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-control border bg-card p-4">
            <ProjectMark title={title.trim() || "Project"} color={value} className="row-span-3 size-14 rounded-card text-lead" />

            <SliderRow
                label="Hue"
                labelId={`${ids}-hue`}
                value={H}
                max={360}
                step={1}
                valueText={`${Math.round(H)}°`}
                track={hueTrack}
                onChange={setHue}
            />
            <SliderRow
                label="Intensity"
                labelId={`${ids}-intensity`}
                value={C}
                max={MARK_MAX_CHROMA}
                step={0.001}
                valueText={`${Math.round((C / MARK_MAX_CHROMA) * 100)}%`}
                track={`linear-gradient(to right, ${at(0, H)}, ${at(MARK_MAX_CHROMA, H)})`}
                onChange={setIntensity}
            />

            <div className="flex items-center gap-3 pt-1">
                <label htmlFor={`${ids}-hex`} className="text-meta font-semibold text-muted-foreground">
                    Hex
                </label>
                <Input
                    id={`${ids}-hex`}
                    value={hexDraft ?? shownHex}
                    onChange={(event) => typeHex(event.target.value)}
                    onBlur={() => setHexDraft(null)}
                    aria-invalid={draftInvalid}
                    aria-describedby={`${ids}-hex-note`}
                    spellCheck={false}
                    autoComplete="off"
                    maxLength={7}
                    className="h-9 w-28 font-mono text-meta"
                />
            </div>
            <p id={`${ids}-hex-note`} className="col-span-2 pt-2 text-meta text-muted-foreground">
                {draftInvalid
                    ? "Use a hex like #2f6b55."
                    : looksLate(C, H)
                      ? "Reds and oranges look like the rust used for late work in lists."
                      : "Paste a brand colour as hex. Every project is drawn at this depth, so initials stay readable."}
            </p>
        </div>
    );
}

function SliderRow({
    label,
    labelId,
    value,
    max,
    step,
    valueText,
    track,
    onChange,
}: {
    label: string;
    labelId: string;
    value: number;
    max: number;
    step: number;
    valueText: string;
    track: string;
    onChange: (value: number[]) => void;
}) {
    return (
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_2.75rem] items-center gap-3">
            <span id={labelId} className="text-meta font-semibold text-muted-foreground">
                {label}
            </span>
            <Slider.Root
                value={[value]}
                min={0}
                max={max}
                step={step}
                onValueChange={onChange}
                className="relative flex h-9 w-full touch-none items-center select-none"
            >
                <Slider.Track className="relative h-3 grow overflow-hidden rounded-full" style={{ background: track }}>
                    <Slider.Range className="absolute h-full" />
                </Slider.Track>
                <Slider.Thumb
                    aria-labelledby={labelId}
                    aria-valuetext={valueText}
                    className="block size-6 rounded-full border-[3px] border-white bg-transparent shadow-[0_0_0_1px_rgb(0_0_0/0.25),0_1px_3px_rgb(0_0_0/0.3)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                />
            </Slider.Root>
            <span className="text-right text-meta font-medium text-muted-foreground tabular-nums">{valueText}</span>
        </div>
    );
}
