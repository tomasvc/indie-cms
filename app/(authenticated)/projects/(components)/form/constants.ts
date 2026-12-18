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
 * Muted hues at one depth, tuned to the sage paper. No red or orange: rust means late, so a
 * project can't wear it. Any other colour can still be typed as a hex value.
 */
export const PROJECT_COLORS = [
    { value: "#2f6b55", name: "Forest" },
    { value: "#2b6e72", name: "Teal" },
    { value: "#3e5f8a", name: "Harbour" },
    { value: "#545a92", name: "Indigo" },
    { value: "#6e4f86", name: "Plum" },
    { value: "#5c6b2e", name: "Moss" },
    { value: "#7a6a35", name: "Bronze" },
    { value: "#4a5552", name: "Graphite" },
] as const;

export const DEFAULT_PROJECT_COLOR = PROJECT_COLORS[0].value;
