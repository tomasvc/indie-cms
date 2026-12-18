import { StatusLabel } from "@/components/status-label";
import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import type { ProjectStatus } from "@/types";

/** Active work is forest; finished and shelved work steps back; the rest is neutral. */
export const PROJECT_STATUS_TONE: Record<ProjectStatus, React.ComponentProps<typeof StatusLabel>["tone"]> = {
    active: "going",
    review: "neutral",
    on_hold: "neutral",
    proposal: "neutral",
    draft: "neutral",
    completed: "quiet",
    archived: "quiet",
};

export function ProjectStatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
    return <StatusLabel label={PROJECT_STATUS_LABEL[status] ?? status} tone={PROJECT_STATUS_TONE[status] ?? "neutral"} className={className} />;
}
