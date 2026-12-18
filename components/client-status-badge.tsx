import { StatusLabel } from "@/components/status-label";
import type { ClientStatus } from "@/types";

const LABEL: Record<ClientStatus, string> = { active: "Active", lead: "Lead", archived: "Archived" };

export function ClientStatusBadge({ status, className }: { status: ClientStatus; className?: string }) {
    return <StatusLabel label={LABEL[status] ?? status} tone={status === "archived" ? "quiet" : "neutral"} className={className} />;
}
