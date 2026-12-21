"use client";

import { useState } from "react";
import { PencilIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { panelClass, SectionTitle } from "@/components/workroom";
import { useFormAction } from "@/hooks/use-form-action";
import { updateProjectScope } from "@/lib/actions/projects";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

/** Long scope text folds after this many characters or lines, with a way to read the rest. */
const FOLD_CHARS = 360;
const FOLD_LINES = 6;

/**
 * What the work covers and what it doesn't, on the project's Overview beside its milestones, where a
 * new request can be checked against it. Edited in place.
 */
export function ProjectScope({ project }: { project: Project }) {
    const [editing, setEditing] = useState(false);
    const included = project.description?.trim() ?? "";
    const excluded = project.out_of_scope?.trim() ?? "";
    const empty = !included && !excluded;
    // A finished project's scope is a record: say what was (not) written, not what to write next
    const finished = project.status === "completed";

    return (
        <section aria-labelledby="scope-title" className={cn(panelClass, "pb-5 @2xl/page:pb-6")}>
            {/* Top-aligned: the title sits where it does in a panel without a button (Schedule), and the 40px button keeps its place */}
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <SectionTitle id="scope-title">Scope</SectionTitle>
                {!editing && !empty && (
                    <Button variant="ghost" className="h-11 rounded-control px-3 text-body font-semibold text-muted-foreground @4xl/page:h-10" onClick={() => setEditing(true)}>
                        <PencilIcon aria-hidden />Edit scope
                    </Button>
                )}
            </div>
            {editing ? (
                <ScopeForm project={project} onDone={() => setEditing(false)} />
            ) : empty ? (
                finished ? (
                    <p className="mt-2 max-w-prose text-body font-medium text-muted-foreground">
                        No scope was written for this project.{" "}
                        <button type="button" onClick={() => setEditing(true)} className="font-semibold text-primary underline-offset-4 hover:underline">
                            Add it for the record
                        </button>
                    </p>
                ) : (
                <p className="mt-2 max-w-prose text-body font-medium text-muted-foreground">
                    Write down what the {project.billing_type === "hourly" ? "work" : "fee"} covers, and what it doesn&apos;t, so a new request can be checked against it.{" "}
                    <button type="button" onClick={() => setEditing(true)} className="font-semibold text-primary underline-offset-4 hover:underline">
                        Add the scope
                    </button>
                </p>
                )
            ) : (
                <dl className="mt-3 grid gap-5 @2xl:grid-cols-2 @2xl:gap-8">
                    <ScopeText label="Included" text={included} placeholder={finished ? "Not written." : "Not written yet."} />
                    <ScopeText label="Not included" text={excluded} placeholder={finished ? "Nothing was ruled out." : "Nothing ruled out yet."} />
                </dl>
            )}
        </section>
    );
}

function ScopeText({ label, text, placeholder }: { label: string; text: string; placeholder: string }) {
    const [open, setOpen] = useState(false);
    const long = text.length > FOLD_CHARS || text.split("\n").length > FOLD_LINES;
    return (
        <div className="min-w-0">
            <dt className="text-meta font-semibold text-muted-foreground">{label}</dt>
            <dd className="mt-1">
                {text ? (
                    <>
                        <p className={cn("max-w-prose text-body font-medium whitespace-pre-line", long && !open && "line-clamp-6")}>{text}</p>
                        {long && (
                            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-1 text-meta font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                                {open ? "Show less" : "Show all"}
                            </button>
                        )}
                    </>
                ) : (
                    <p className="text-body font-medium text-muted-foreground">{placeholder}</p>
                )}
            </dd>
        </div>
    );
}

function ScopeForm({ project, onDone }: { project: Project; onDone: () => void }) {
    const { state, isPending, onSubmit, errors } = useFormAction(updateProjectScope, { onSuccess: onDone });
    return (
        <form onSubmit={onSubmit} noValidate className="mt-3 grid gap-4">
            <input type="hidden" name="id" value={project.id} />
            <div className="grid gap-4 @2xl:grid-cols-2">
                <Field data-invalid={!!errors("description")}>
                    <FieldLabel htmlFor="scope-included">Included</FieldLabel>
                    <Textarea
                        id="scope-included"
                        name="description"
                        defaultValue={project.description ?? ""}
                        maxLength={2000}
                        placeholder={"Deliverables, rounds of revisions, what's handed over"}
                        className="min-h-32"
                        autoFocus
                        aria-invalid={!!errors("description")}
                    />
                    <FieldError errors={errors("description")} />
                </Field>
                <Field data-invalid={!!errors("out_of_scope")}>
                    <FieldLabel htmlFor="scope-excluded">Not included</FieldLabel>
                    <Textarea
                        id="scope-excluded"
                        name="out_of_scope"
                        defaultValue={project.out_of_scope ?? ""}
                        maxLength={4000}
                        placeholder="Copywriting, photography, extra rounds, hosting"
                        className="min-h-32"
                        aria-invalid={!!errors("out_of_scope")}
                    />
                    <FieldError errors={errors("out_of_scope")} />
                </Field>
            </div>
            {state.error && !state.fieldErrors && <FieldError>{state.error}</FieldError>}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
                <Button type="submit" disabled={isPending} pending={isPending}>{isPending ? "Saving…" : "Save scope"}</Button>
            </div>
        </form>
    );
}
