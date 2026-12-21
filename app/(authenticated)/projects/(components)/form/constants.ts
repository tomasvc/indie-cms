import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import { CURRENCY_CODES } from "@/lib/constants/profile";
import type { ProjectStatus } from "@/types";

// Ordered by what you know when a job starts: what it is, who it's for, the fee and the dates.
// Status and estimates are optional extras. Progress comes from tasks, so it is never edited here.
export const SECTIONS = [
    {
        id: "basics",
        label: "Basics",
        description: "What the work is, and what it covers. Only the title is required.",
    },
    {
        id: "client",
        label: "Client",
        description: "Who the work is for. Required.",
    },
    {
        id: "financials",
        label: "Fee & budget",
        description: "A fixed fee or an hourly rate, and the most time you can spend.",
    },
    {
        id: "timeline",
        label: "Timeline",
        description: "Late work is flagged from the due date.",
    },
    {
        id: "status",
        label: "Status",
        description: "Where the project stands, and how urgent it is.",
    },
    {
        id: "time",
        label: "Time estimate",
        description: "Optional. Compared with the hours you log.",
    },
] as const;

// In the order work moves through them, with the same words every list uses
export const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = (
    ["draft", "proposal", "active", "review", "on_hold", "completed", "archived"] as const
).map((value) => ({ value, label: PROJECT_STATUS_LABEL[value] }));

export const PRIORITY_OPTIONS = [
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
] as const;

export const CURRENCIES = CURRENCY_CODES;

/**
 * Muted hues at one depth, tuned to the rose-grey paper. No red or orange: rust means late, so a
 * project can't wear it. Custom picks any hue and intensity, or takes a pasted hex.
 */
export const PROJECT_COLORS = [
    { value: "oklch(0.4811 0.0726 167)", name: "Forest" },
    { value: "oklch(0.498 0.067 200.7)", name: "Teal" },
    { value: "oklch(0.48 0.08 255.5)", name: "Harbour" },
    { value: "oklch(0.488 0.09 278)", name: "Indigo" },
    { value: "oklch(0.483 0.093 309)", name: "Plum" },
    { value: "oklch(0.501 0.087 121)", name: "Moss" },
    { value: "oklch(0.528 0.075 93)", name: "Bronze" },
    { value: "oklch(0.439 0.015 177)", name: "Graphite" },
] as const;

/** Plum: the swatch closest to the mulberry accent */
export const DEFAULT_PROJECT_COLOR = PROJECT_COLORS[4].value;

/** For optional number fields: a cleared field means none (0), not "must be a number". */
export const emptyAsZero = (value: unknown) => (value === "" || value === null || value === undefined ? 0 : Number(value));
