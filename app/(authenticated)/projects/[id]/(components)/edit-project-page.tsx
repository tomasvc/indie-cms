"use client";

import { DialogExit } from "@/components/dialog-exit";
import { use, useState } from "react";
import { notFound, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { SaveIcon } from "lucide-react";
import { Client, Project } from "@/types";
import { handleUpdateProject } from "@/lib/actions/projects";
import { useServerAction } from "@/hooks/use-server-action";
import { projectsQuery } from "@/lib/queries/projects";
import { tagsText } from "@/lib/helpers/projects";
import { normalizeColour } from "@/lib/colour";
import { clientsQuery } from "@/lib/queries/clients";
import { projectTasksQuery } from "@/lib/queries/tasks";
import { projectTimeEntriesQuery } from "@/lib/queries/time-entries";
import { profileQuery } from "@/lib/queries/account";
import { money } from "@/components/workroom";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DEFAULT_PROJECT_COLOR, ProjectFormLayout, type ProjectFormValues } from "../../(components)/form";
import { ProjectFormFallback } from "../../(components)/form/project-form-fallback";

const toDateInput = (value: string | null | undefined) => value?.slice(0, 10) ?? "";

function toFormValues(project: Project, businessCurrency: string): ProjectFormValues {
    return {
        title: project.title ?? "",
        description: project.description ?? "",
        outOfScope: project.out_of_scope ?? "",
        category: project.category ?? "",
        // A colour saved before the switch to OKLCH shows as its matching swatch, not as Custom
        color: normalizeColour(project.color ?? "") ?? DEFAULT_PROJECT_COLOR,
        tags: tagsText(project.tags),
        status: project.status ?? "active",
        priority: project.priority ?? "medium",
        currency: project.currency || businessCurrency,
        billingType: project.billing_type ?? "fixed",
        hourlyRate: Number(project.hourly_rate ?? 0),
        value: project.value ?? 0,
        budget: project.budget ?? 0,
        estimatedHours: project.estimated_hours ?? 0,
        startDate: toDateInput(project.start_date),
        dueDate: toDateInput(project.due_date),
        completedDate: toDateInput(project.completed_date),
        clientId: project.client_id ?? "",
    };
}

export function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const { data: project } = useQuery({ ...projectsQuery, select: (projects) => projects.find((p) => p.id === id) ?? null });
    const { data: clients } = useQuery(clientsQuery);
    const { data: loggedHours } = useQuery({
        ...projectTimeEntriesQuery(id),
        select: (entries) => entries.reduce((sum, entry) => sum + entry.hours, 0),
    });
    const { data: tasks } = useQuery(projectTasksQuery(id));
    const { data: profile } = useQuery(profileQuery);

    if (project === undefined || !clients || loggedHours === undefined || !tasks || profile === undefined) return <ProjectFormFallback />;
    if (!project) notFound();

    return (
        <EditProjectForm
            project={project}
            clients={clients}
            businessCurrency={profile?.currency || "USD"}
            businessRate={Number(profile?.hourly_rate) || 0}
            loggedHours={loggedHours}
            taskProgress={tasks.length > 0 ? { done: tasks.filter((task) => task.status === "done").length, total: tasks.length } : null}
        />
    );
}

function EditProjectForm({
    project,
    clients,
    businessCurrency,
    businessRate,
    loggedHours,
    taskProgress,
}: {
    project: Project;
    clients: Client[];
    businessCurrency: string;
    businessRate: number;
    loggedHours: number;
    /** Set when the project has tasks: progress then comes from them. */
    taskProgress: { done: number; total: number } | null;
}) {
    const [updateProject] = useServerAction(handleUpdateProject);
    const router = useRouter();
    // Moving the fee or the dates asks what changed, and the answer is kept with the change
    const [asking, setAsking] = useState<{ changes: string[]; resolve: (reason: string | null) => void } | null>(null);

    async function confirm(values: ProjectFormValues) {
        const changes = termsChanged(project, values, businessCurrency);
        if (changes.length === 0) return {};
        const answer = await new Promise<string | null>((resolve) => setAsking({ changes, resolve }));
        setAsking(null);
        return answer === null ? null : { changeReason: answer };
    }

    async function save(values: ProjectFormValues) {
        const result = await updateProject(project.id, values);
        // Completing here goes on to the closing checklist on the project page
        const justCompleted = values.status === "completed" && project.status !== "completed";
        // Navigating after the mutation settles means the project page opens on the saved data
        if (result.ok) router.push(`/projects/${project.id}${justCompleted ? "?closing=1" : ""}`);
        return result;
    }

    return (
        <>
        <ProjectFormLayout
            defaultValues={toFormValues(project, businessCurrency)}
            clients={clients}
            onSubmit={save}
            confirm={confirm}
            cancelHref={`/projects/${project.id}`}
            eyebrow="Editing"
            fallbackTitle={project.title}
            heading="Edit project"
            submitLabel="Save changes"
            pendingLabel="Saving…"
            submitIcon={SaveIcon}
            businessCurrency={businessCurrency}
            businessRate={businessRate}
            loggedHours={loggedHours}
            taskProgress={taskProgress}
        />
        <DialogExit value={asking}>
            {(shown, open) => <WhatChangedDialog changes={shown.changes} open={open} onAnswer={shown.resolve} />}
        </DialogExit>
        </>
    );
}

const day = (iso: string) => (iso ? new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)) : "none");

/** The changes to the agreed terms (fee and dates) this save would make, in words. */
function termsChanged(project: Project, values: ProjectFormValues, businessCurrency: string) {
    const before = toFormValues(project, businessCurrency);
    const changes: string[] = [];
    if (Number(before.value) !== Number(values.value)) {
        changes.push(`Fee: ${money(Number(before.value) || 0, before.currency, "en")} → ${money(Number(values.value) || 0, values.currency, "en")}`);
    }
    if (before.startDate !== values.startDate) changes.push(`Start: ${day(before.startDate)} → ${day(values.startDate)}`);
    if (before.dueDate !== values.dueDate) changes.push(`Due: ${day(before.dueDate)} → ${day(values.dueDate)}`);
    return changes;
}

function WhatChangedDialog({ changes, open, onAnswer }: { changes: string[]; open: boolean; onAnswer: (reason: string | null) => void }) {
    const [reason, setReason] = useState("");
    return (
        <AlertDialog open={open} onOpenChange={(open) => !open && onAnswer(null)}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>What changed?</AlertDialogTitle>
                    <AlertDialogDescription asChild>
                        <div>
                            <p>The project&apos;s history keeps each change with its reason, so the original agreement stays on record.</p>
                            <ul className="mt-2 grid gap-1 font-semibold text-foreground tabular-nums">
                                {changes.map((change) => <li key={change}>{change}</li>)}
                            </ul>
                        </div>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <Field>
                    <FieldLabel htmlFor="change-reason">
                        Reason <span className="font-medium text-muted-foreground">Optional</span>
                    </FieldLabel>
                    <Textarea
                        id="change-reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        maxLength={500}
                        rows={3}
                        placeholder="e.g. Client added an onboarding flow; agreed by email on Dec 12"
                        autoFocus
                    />
                </Field>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => onAnswer(null)}>Back to editing</AlertDialogCancel>
                    <Button onClick={() => onAnswer(reason.trim())}>Save changes</Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
