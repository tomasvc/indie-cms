import type { Project } from "@/types";

/** Order a freelancer scans projects in: live work first, finished and shelved work last. */
export const PROJECT_STATUS_ORDER: Record<Project["status"], number> = {
    active: 0,
    review: 1,
    on_hold: 2,
    proposal: 3,
    draft: 4,
    completed: 5,
    archived: 6,
};

export const PROJECT_STATUS_LABEL: Record<Project["status"], string> = {
    active: "Active",
    review: "In review",
    on_hold: "On hold",
    proposal: "Proposal",
    draft: "Draft",
    completed: "Completed",
    archived: "Archived",
};

/** By status, then soonest due date (undated last), then title. */
export function sortProjects<T extends Pick<Project, "status" | "due_date" | "title">>(projects: T[]) {
    return [...projects].sort(
        (a, b) =>
            (PROJECT_STATUS_ORDER[a.status] ?? 9) - (PROJECT_STATUS_ORDER[b.status] ?? 9) ||
            (a.due_date || "9999").localeCompare(b.due_date || "9999") ||
            a.title.localeCompare(b.title)
    );
}

/**
 * Progress is the share of a project's tasks that are done; the database keeps it in step with them.
 * A project without tasks has no progress to show, so any figure stored before then is dropped.
 */
export function withTaskProgress<T extends { progress?: number | null }>(row: T & { tasks?: { count: number }[] | null }) {
    const { tasks, ...project } = row;
    const taskCount = tasks?.[0]?.count ?? 0;
    return { ...project, progress: taskCount > 0 ? Math.min(100, Math.round(Number(project.progress ?? 0))) : null } as Omit<T, "tasks"> & { progress: number | null };
}

export type ProjectTag = { id: string; name: string; color: string };

/**
 * Tags as stored on a project, from the comma-separated text the form edits. Each tag keeps one
 * spelling (the first one typed) and a stable id from its name, so renaming the list doesn't
 * duplicate tags that are already there.
 */
export function parseTags(text: string | null | undefined): ProjectTag[] {
    const seen = new Set<string>();
    const tags: ProjectTag[] = [];
    for (const raw of (text ?? "").split(",")) {
        const name = raw.trim().replace(/\s+/g, " ");
        const key = name.toLowerCase();
        if (!name || seen.has(key)) continue;
        seen.add(key);
        tags.push({ id: key.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || key, name, color: "" });
    }
    return tags;
}

/** The form's text for stored tags: the round trip `parseTags(tagsText(tags))` keeps every tag. */
export function tagsText(tags: readonly { name: string }[] | null | undefined) {
    return (tags ?? []).map((tag) => tag.name).join(", ");
}
