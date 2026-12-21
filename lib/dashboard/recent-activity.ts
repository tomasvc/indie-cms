import type { DashboardCoreData } from "@/lib/queries/dashboard";
import { isOverdue, invoiceRef } from "@/lib/helpers/invoices";
import { addDaysISO, formatMoney, todayISO } from "@/lib/money";

// Active clients with no contact for this long show up as needing a follow-up
const FOLLOW_UP_AFTER_DAYS = 30;

export type ActivityKind =
    | "sent"
    | "reminded"
    | "paid"
    | "part-paid"
    | "voided"
    | "revised"
    | "overdue"
    | "finished"
    | "milestone"
    | "completed"
    | "note"
    | "new-project"
    | "new-client"
    | "follow-up";

export type ActivityItem = {
    id: string;
    /** What happened, for choosing the row's icon. */
    kind: ActivityKind;
    /** What happened, as a short sentence. */
    text: string;
    /** ISO timestamp, or a yyyy-MM-dd date for things that happen on a day (falling overdue, a follow-up). */
    timestamp: string;
    dateOnly: boolean;
    href: string;
};

type Data = Record<string, unknown>;
const str = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);
const NOTE_WORD: Record<string, string> = { call: "Call", email: "Email", meeting: "Meeting" };

/**
 * What happened, newest first: the event log (payments, sends and reminders, finished tasks and
 * milestones, logged contact, new work) at the time each happened, plus two things that happen on a
 * day rather than at a moment: an invoice falling overdue, and a client due a follow-up.
 */
export function getRecentActivity(coreData: DashboardCoreData, limit = 15, today = todayISO(), locale = "en"): ActivityItem[] {
    const items: ActivityItem[] = [];
    const projectTitle = new Map(coreData.projects.map((project) => [project.id, project.title]));
    // Clients go by their business, as everywhere else in the app; the contact person is the fallback
    const clientName = new Map(coreData.clients.map((client) => [client.id, client.company?.trim() || client.name]));

    for (const event of coreData.events) {
        const data = event.data as Data;
        const client = (event.client_id && clientName.get(event.client_id)) || str(data.name) || "a client";
        const project = (event.project_id && projectTitle.get(event.project_id)) || str(data.project) || (event.kind === "project.created" ? str(data.title) : null);
        const code = str(data.code);
        const invoiceHref = event.invoice_id ? `/invoices/${event.invoice_id}` : "/invoices";
        const projectHref = event.project_id ? `/projects/${event.project_id}` : "/projects";
        const clientHref = event.client_id ? `/clients/${event.client_id}` : "/clients";
        const at = { id: event.id, timestamp: event.occurred_at, dateOnly: false };

        switch (event.kind) {
            case "payment.received": {
                const settled = data.settled === true;
                const amount = formatMoney(Number(data.amount) || 0, str(data.currency) ?? "USD", locale);
                items.push({
                    ...at,
                    kind: settled ? "paid" : "part-paid",
                    text: settled ? `${client} paid ${invoiceRef(code)}` : `${client} paid ${amount} of ${invoiceRef(code)}`,
                    href: invoiceHref,
                });
                break;
            }
            case "invoice.sent":
                // The app records the send; it doesn't deliver the email, so it says what was recorded
                items.push({ ...at, kind: "sent", text: `Marked ${invoiceRef(code)} as sent to ${client}`, href: invoiceHref });
                break;
            case "invoice.reminded":
                items.push({ ...at, kind: "reminded", text: `Reminded ${client} about ${invoiceRef(code)}`, href: invoiceHref });
                break;
            case "invoice.voided":
                items.push({ ...at, kind: "voided", text: `Voided ${invoiceRef(code)}`, href: invoiceHref });
                break;
            case "invoice.revised":
                items.push({ ...at, kind: "revised", text: `Revised ${invoiceRef(code)} for ${client}`, href: invoiceHref });
                break;
            case "task.completed":
                items.push({ ...at, kind: "finished", text: `Finished “${str(data.title) ?? "a task"}”${project ? ` on ${project}` : ""}`, href: projectHref });
                break;
            case "milestone.reached":
                items.push({ ...at, kind: "milestone", text: `Reached “${str(data.title) ?? "a milestone"}”${project ? ` on ${project}` : ""}`, href: projectHref });
                break;
            case "project.status_changed":
                if (data.to === "completed") items.push({ ...at, kind: "completed", text: `Completed ${project ?? "a project"}`, href: projectHref });
                break;
            case "note.logged": {
                const kind = str(data.kind) ?? "note";
                const lead = kind === "note"
                    ? `Note on ${project ?? client}`
                    : kind === "decision"
                      ? `Agreed with ${client}`
                      : `${NOTE_WORD[kind] ?? "Contact"} with ${client}`;
                const excerpt = str(data.excerpt);
                items.push({ ...at, kind: "note", text: excerpt ? `${lead}: ${excerpt}` : lead, href: event.client_id ? clientHref : projectHref });
                break;
            }
            case "project.created":
                items.push({ ...at, kind: "new-project", text: `New project: ${project ?? "Untitled"}`, href: projectHref });
                break;
            case "client.created":
                items.push({ ...at, kind: "new-client", text: `New client: ${client}`, href: clientHref });
                break;
        }
    }

    for (const invoice of coreData.invoices) {
        if (!isOverdue(invoice, today) || !invoice.due_date) continue;
        items.push({
            id: `invoice-overdue-${invoice.id}`,
            kind: "overdue",
            text: `${invoiceRef(invoice.code)} to ${clientName.get(invoice.client_id) ?? "a client"} became overdue`,
            timestamp: addDaysISO(invoice.due_date.slice(0, 10), 1),
            dateOnly: true,
            href: `/invoices/${invoice.id}`,
        });
    }

    const followUpCutoff = addDaysISO(today, -FOLLOW_UP_AFTER_DAYS);
    for (const client of coreData.clients) {
        if (client.status !== "active" || !client.last_contact || client.last_contact.slice(0, 10) >= followUpCutoff) continue;
        items.push({
            id: `client-follow-up-${client.id}`,
            kind: "follow-up",
            text: `${client.company?.trim() || client.name} is due a follow-up`,
            timestamp: addDaysISO(client.last_contact.slice(0, 10), FOLLOW_UP_AFTER_DAYS),
            dateOnly: true,
            href: `/clients/${client.id}`,
        });
    }

    // A day-only item sorts at the start of its day, below what happened later that day; future ones
    // (a follow-up that isn't due yet) aren't activity
    const now = new Date().toISOString();
    const sortKey = (item: ActivityItem) => (item.dateOnly ? `${item.timestamp.slice(0, 10)}T00:00:00.000Z` : new Date(item.timestamp).toISOString());
    return items
        .filter((item) => (item.dateOnly ? item.timestamp <= today : sortKey(item) <= now))
        .sort((a, b) => sortKey(b).localeCompare(sortKey(a)))
        .slice(0, limit);
}
