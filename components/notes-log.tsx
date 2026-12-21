"use client";

import { useFlip } from "@/hooks/use-flip";
import { useRetained } from "@/hooks/use-retained";
import { useState } from "react";
import Link from "next/link";
import { HandshakeIcon, MailIcon, MessageSquarePlusIcon, PhoneIcon, StickyNoteIcon, UsersIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Segmented } from "@/components/segmented";
import { RowActions } from "@/components/row-actions";
import { EmptyState } from "@/components/empty-state";
import { headerActionClass, MetaLine, panelClass, SectionTitle, shortDate } from "@/components/workroom";
import { useEntityDialog } from "@/hooks/use-entity-dialog";
import { useFormAction } from "@/hooks/use-form-action";
import { useServerAction } from "@/hooks/use-server-action";
import { createNote, deleteNote, updateNote } from "@/lib/actions/notes";
import { todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Note, NoteKind } from "@/types";

const SHOWN = 5;

export const NOTE_KIND: Record<NoteKind, { label: string; icon: React.ComponentType<{ className?: string }>; placeholder: string }> = {
    call: { label: "Call", icon: PhoneIcon, placeholder: "e.g. Talked through the homepage feedback; they want the hero simpler" },
    email: { label: "Email", icon: MailIcon, placeholder: "e.g. Sent the revised timeline and asked for sign-off by Friday" },
    meeting: { label: "Meeting", icon: UsersIcon, placeholder: "e.g. Kick-off with the marketing team: goals, audiences, launch date" },
    decision: { label: "Decision", icon: HandshakeIcon, placeholder: "e.g. Agreed by email: the ticket wallet is added to scope for £6,500" },
    note: { label: "Note", icon: StickyNoteIcon, placeholder: "e.g. Prefers calls before 11am; invoices go to accounts@" },
};
const KINDS = Object.keys(NOTE_KIND) as NoteKind[];

type Subject = { clientId?: string | null; projectId?: string | null };

/**
 * The log of a client relationship: calls, emails, meetings, decisions and plain notes, newest
 * first. Anything but a plain note is contact, and moves the client's Last contact.
 * On a client page `projects` names the project a note was logged on.
 */
export function NotesLog({ notes, subject, projects, locale, title = "Notes", action = true, className }: {
    notes: Note[];
    subject: Subject;
    /** Project titles by id, to show which project a note belongs to. */
    projects?: Map<string, string>;
    locale: string;
    title?: string;
    /** Off where the page header already offers Log contact. */
    action?: boolean;
    className?: string;
}) {
    const { editEntity: editing, openEdit, closeEdit, deleteId, openDelete, closeDelete } = useEntityDialog<Note>();
    // What the edit dialog shows, kept while it animates closed
    const shownNote = useRetained(editing);
    const [runDelete, isDeleting] = useServerAction(deleteNote);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [all, setAll] = useState(false);
    const listRef = useFlip<HTMLOListElement>();
    const today = todayISO();
    const shown = all ? notes : notes.slice(0, SHOWN);

    async function handleDelete(id: string) {
        setDeleteError(null);
        const formData = new FormData();
        formData.set("id", id);
        const result = await runDelete(formData);
        if (result.error) setDeleteError(result.error);
        else closeDelete();
    }

    return (
        <section aria-labelledby="notes-title" className={cn(panelClass, className)}>
            {/* Top-aligned: the title sits where it does in a panel without a button (Schedule), and the 40px button keeps its place */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <SectionTitle id="notes-title">{title}</SectionTitle>
                {action && <LogNoteDialog subject={subject} defaultKind={subject.projectId ? "note" : "call"} />}
            </div>

            {notes.length === 0 ? (
                <EmptyState size="compact" art="activity" title="Nothing logged yet">
                    Calls, emails, meetings and what was agreed, each with its date. Logging contact keeps Last contact current.
                </EmptyState>
            ) : (
                <ol ref={listRef} className="mt-1">
                    {shown.map((note) => {
                        const kind = NOTE_KIND[note.kind] ?? NOTE_KIND.note;
                        const Icon = kind.icon;
                        const project = note.project_id && projects ? projects.get(note.project_id) : null;
                        return (
                            <li key={note.id} data-flip={note.id} className="group/row grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-start gap-x-3 border-t py-3.5 first:border-t-0">
                                <time dateTime={note.happened_on} className="pt-px text-body font-medium text-muted-foreground">{shortDate(note.happened_on, locale, today)}</time>
                                <div className="min-w-0">
                                    <MetaLine className="text-meta font-semibold text-muted-foreground">
                                        <span className={cn("shrink-0", note.kind === "decision" && "text-foreground")}>
                                            {/* Inline, centred on the capitals (half the cap height less half its 14px) */}
                                            <Icon className="mr-1.5 inline-block size-3.5 align-[calc(0.5cap-7px)]" aria-hidden />
                                            {kind.label}
                                        </span>
                                        {project && (
                                            <Link href={`/projects/${note.project_id}`} className="truncate font-medium underline-offset-4 hover:text-foreground hover:underline">{project}</Link>
                                        )}
                                    </MetaLine>
                                    <p className="mt-0.5 text-body font-medium break-words whitespace-pre-line">{note.body}</p>
                                </div>
                                <RowActions
                                    name={`the ${kind.label.toLowerCase()} from ${shortDate(note.happened_on, locale, today)}`}
                                    onEdit={() => openEdit(note)}
                                    onDelete={() => openDelete(note.id)}
                                    desktopClassName="-mr-2 gap-0.5 transition-opacity duration-150 pointer-fine:opacity-0 pointer-fine:group-hover/row:opacity-100 group-focus-within/row:opacity-100"
                                />
                            </li>
                        );
                    })}
                </ol>
            )}
            {notes.length > SHOWN && (
                <button
                    type="button"
                    onClick={() => setAll(!all)}
                    aria-expanded={all}
                    className="-mx-1 mt-1 flex min-h-12 w-full items-center border-t px-1 text-body font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    {all ? "Show fewer" : `Show all ${notes.length} notes`}
                </button>
            )}

            <Dialog open={!!editing} onOpenChange={(open) => !open && closeEdit()}>
                <DialogContent>
                    {shownNote && <NoteForm key={shownNote.id} subject={subject} note={shownNote} onDone={closeEdit} />}
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={!!deleteId}
                onOpenChange={(open) => {
                    if (open) return;
                    setDeleteError(null);
                    closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete this note?</AlertDialogTitle>
                        <AlertDialogDescription>It&apos;s removed from the log for good, and Last contact is worked out again without it.</AlertDialogDescription>
                    </AlertDialogHeader>
                    {deleteError && <p className="text-body text-destructive" role="alert">{deleteError}</p>}
                    <AlertDialogFooter>
                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                if (deleteId) void handleDelete(deleteId);
                            }}
                            disabled={isDeleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {isDeleting ? "Deleting…" : "Delete note"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}

/** "Log contact": the quick way in, wherever the client or project is open. */
export function LogNoteDialog({ subject, defaultKind = "call", trigger, open: controlledOpen, onOpenChange }: { subject: Subject; defaultKind?: NoteKind; trigger?: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void }) {
    const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
    const open = controlledOpen ?? uncontrolledOpen;
    const setOpen = onOpenChange ?? setUncontrolledOpen;
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ?? (
                    <Button variant="outline" className={headerActionClass}>
                        <MessageSquarePlusIcon aria-hidden />
                        Log contact
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent>
                <NoteForm subject={subject} defaultKind={defaultKind} onDone={() => setOpen(false)} />
            </DialogContent>
        </Dialog>
    );
}

function NoteForm({ subject, note, defaultKind = "call", onDone }: { subject: Subject; note?: Note; defaultKind?: NoteKind; onDone: () => void }) {
    const isEdit = !!note;
    const idPrefix = isEdit ? "edit-note" : "new-note";
    const [kind, setKind] = useState<NoteKind>(note?.kind ?? defaultKind);
    const { state, isPending, onSubmit, errors } = useFormAction(isEdit ? updateNote : createNote, { onSuccess: onDone });
    const today = todayISO();

    return (
        <form onSubmit={onSubmit} noValidate>
            {note && <input type="hidden" name="id" value={note.id} />}
            <input type="hidden" name="client_id" value={note?.client_id ?? subject.clientId ?? ""} />
            <input type="hidden" name="project_id" value={note?.project_id ?? subject.projectId ?? ""} />
            <input type="hidden" name="kind" value={kind} />
            <DialogHeader>
                <DialogTitle>{isEdit ? "Edit note" : "Log contact"}</DialogTitle>
                <DialogDescription>
                    {kind === "note"
                        ? "A note for yourself. It stays in the log but doesn't count as contact."
                        : "What was said or agreed, and when. It moves the client's Last contact."}
                </DialogDescription>
            </DialogHeader>
            <FieldGroup className="gap-4 py-4">
                <FieldSet className="gap-2">
                    <FieldLegend variant="label" className="mb-0 leading-none text-foreground">Kind</FieldLegend>
                    <Segmented label="Kind" value={kind} onChange={setKind} surface="panel" className="grid grid-cols-3 *:justify-center *:px-2 sm:grid-cols-5" options={KINDS.map((value) => ({ value, label: NOTE_KIND[value].label }))} />
                    <FieldError errors={errors("kind")} />
                </FieldSet>
                <Field data-invalid={!!errors("body")}>
                    <FieldLabel htmlFor={`${idPrefix}-body`}>{kind === "decision" ? "What was agreed" : "What happened"}</FieldLabel>
                    <Textarea
                        id={`${idPrefix}-body`}
                        name="body"
                        rows={4}
                        maxLength={2000}
                        defaultValue={note?.body ?? ""}
                        placeholder={NOTE_KIND[kind].placeholder}
                        autoFocus
                        aria-invalid={!!errors("body")}
                    />
                    <FieldError errors={errors("body")} />
                </Field>
                <Field data-invalid={!!errors("happened_on")} className="max-w-48">
                    <FieldLabel htmlFor={`${idPrefix}-date`}>Date</FieldLabel>
                    <Input id={`${idPrefix}-date`} name="happened_on" type="date" max={today} defaultValue={note?.happened_on?.slice(0, 10) ?? today} aria-invalid={!!errors("happened_on")} />
                    <FieldError errors={errors("happened_on")} />
                </Field>
                {state.error && !state.fieldErrors && <FieldError>{state.error}</FieldError>}
                {state.fieldErrors?.client_id && <FieldError errors={errors("client_id")} />}
            </FieldGroup>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
                <Button type="submit" disabled={isPending} pending={isPending}>
                    {isPending ? "Saving…" : isEdit ? "Save changes" : "Log it"}
                </Button>
            </DialogFooter>
        </form>
    );
}
