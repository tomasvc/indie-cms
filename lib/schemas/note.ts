import { z } from "zod";
import { id, optionalId, requiredDate, requiredText } from "./common";

export const NOTE_KINDS = ["call", "email", "meeting", "decision", "note"] as const;

const noteFields = z.object({
    kind: z.enum(NOTE_KINDS, { error: "Choose what kind of note it is" }),
    body: requiredText("What happened", 2000),
    happened_on: requiredDate("Date"),
    /** At least one of these: a project's note belongs to its client as well. */
    client_id: optionalId("Client"),
    project_id: optionalId("Project"),
});

const hasSubject = (value: { client_id: string; project_id: string }) => !!value.client_id || !!value.project_id;

export const noteCreateSchema = noteFields.refine(hasSubject, { error: "Choose a client or a project", path: ["client_id"] });
export const noteUpdateSchema = noteFields.extend({ id: id("Note") }).refine(hasSubject, { error: "Choose a client or a project", path: ["client_id"] });
