"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PG_ERROR, databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { id as idSchema, toNullable } from "@/lib/schemas/common";
import { closeProjectSchema, projectFormSchema, projectScopeSchema, projectStatusSchema, type ProjectFormValues } from "@/lib/schemas/project";
import { parseTags } from "@/lib/helpers/projects";
import { todayISO } from "@/lib/money";

async function requireUser() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");
    return { supabase, user };
}

function toProjectRow(values: ProjectFormValues) {
    return {
        title: values.title,
        description: values.description,
        out_of_scope: toNullable(values.outOfScope),
        category: toNullable(values.category),
        tags: parseTags(values.tags),
        color: values.color,
        status: values.status,
        priority: values.priority,
        currency: values.currency,
        billing_type: values.billingType,
        // The billing rate on hourly work; on a fixed fee, what an hour of your time is worth against it
        hourly_rate: values.hourlyRate > 0 ? values.hourlyRate : null,
        value: values.value,
        budget: values.budget,
        estimated_hours: values.estimatedHours,
        start_date: toNullable(values.startDate),
        due_date: toNullable(values.dueDate),
        completed_date: toNullable(values.completedDate),
        client_id: toNullable(values.clientId),
    };
}

export async function handleCreateProject(input: ProjectFormValues): Promise<ActionState> {
    const parsed = projectFormSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);

    const { supabase, user } = await requireUser();
    const id = crypto.randomUUID();

    const { error } = await supabase.from("projects").insert({
        id,
        user_id: user.id,
        ...toProjectRow(parsed.data),
    });

    if (error) return databaseError(error, "Couldn't create this project. Please try again.");
    redirect(`/projects/${id}`);
}

export async function handleUpdateProject(id: string, input: ProjectFormValues): Promise<ActionState> {
    const parsedId = idSchema("Project").safeParse(id);
    if (!parsedId.success) return { error: "This project couldn't be found." };

    const parsed = projectFormSchema.safeParse(input);
    if (!parsed.success) return validationError(parsed.error);

    const { supabase, user } = await requireUser();

    // Progress isn't edited here: a database trigger keeps it in step with the project's tasks.
    // The reason rides along with the change, and the change log takes it (and clears it).
    const row = { ...toProjectRow(parsed.data), change_reason: toNullable(parsed.data.changeReason ?? "") };

    const { error } = await supabase
        .from("projects")
        .update(row)
        .eq("id", parsedId.data)
        .eq("user_id", user.id);

    if (error) return databaseError(error, "Couldn't save your changes. Please try again.");
    return { ok: true };
}

const projectIdFormSchema = z.object({ id: idSchema("Project") });

export async function handleDeleteProject(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = projectIdFormSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: "This project couldn't be found." };

    const { supabase, user } = await requireUser();

    const { error } = await supabase.from("projects")
        .delete()
        .eq("id", parsed.data.id)
        .eq("user_id", user.id);

    if (error?.code === PG_ERROR.FOREIGN_KEY_VIOLATION) {
        return { error: "This project has invoices, time or expenses on it, so it can't be deleted. Archive it instead." };
    }
    if (error) return databaseError(error, "Couldn't delete this project. Please try again.");
    redirect("/projects");
}

export async function handleArchiveProject(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = projectIdFormSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: "This project couldn't be found." };

    const { supabase, user } = await requireUser();

    const { error } = await supabase.from("projects")
        .update({ status: "archived" })
        .eq("id", parsed.data.id)
        .eq("user_id", user.id);

    if (error) return databaseError(error, "Couldn't archive this project. Please try again.");
    redirect("/projects");
}

const OPEN_STATUSES = new Set(["draft", "proposal", "active", "review", "on_hold"]);

export async function updateProjectStatus(projectId: string, status: string): Promise<ActionState> {
    const parsedId = idSchema("Project").safeParse(projectId);
    if (!parsedId.success) return { error: "This project couldn't be found." };
    const parsedStatus = projectStatusSchema.safeParse(status);
    if (!parsedStatus.success) return { error: "That status isn't available." };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "You need to sign in again." };

    const update: { status: string; completed_date?: string | null } = { status: parsedStatus.data };
    if (OPEN_STATUSES.has(parsedStatus.data)) update.completed_date = null;

    const { error } = await supabase.from("projects")
        .update(update)
        .eq("id", parsedId.data)
        .eq("user_id", user.id);

    if (error) return databaseError(error, "Couldn't move this project. Please try again.");
    return { ok: true };
}

export async function updateProjectDueDate(projectId: string, dueDate: string | null): Promise<ActionState> {
    const parsedId = idSchema("Project").safeParse(projectId);
    if (!parsedId.success) return { error: "This project couldn't be found." };
    const trimmed = dueDate?.trim() || null;
    if (trimmed && !/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return { error: "Enter a valid date." };

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "You need to sign in again." };

    const { error } = await supabase.from("projects")
        .update({ due_date: trimmed })
        .eq("id", parsedId.data)
        .eq("user_id", user.id);

    if (error) return databaseError(error, "Couldn't update the due date. Please try again.");
    return { ok: true };
}

export async function updateProjectScope(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = projectScopeSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);

    const { supabase, user } = await requireUser();
    const { error } = await supabase
        .from("projects")
        .update({ description: parsed.data.description, out_of_scope: toNullable(parsed.data.out_of_scope) })
        .eq("id", parsed.data.id)
        .eq("user_id", user.id);
    if (error) return databaseError(error, "Couldn't save the scope. Please try again.");
    return { ok: true };
}

/**
 * The closing checklist, applied in one transaction: the completed date, optionally ticking off the
 * open tasks on that day (and the milestones not yet reached), and optionally writing off fee that
 * won't be invoiced.
 */
export async function closeProject(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = closeProjectSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    if (parsed.data.completed_on > todayISO()) {
        return { error: "Please fix the highlighted fields.", fieldErrors: { completed_on: ["That day hasn't happened yet"] } };
    }

    const { supabase } = await requireUser();
    const { error } = await supabase.rpc("close_project", {
        p_project_id: parsed.data.id,
        p_completed_on: parsed.data.completed_on,
        p_finish_open_tasks: parsed.data.finish_open_tasks,
        p_write_off: parsed.data.write_off ? parsed.data.write_off_amount : null,
        p_write_off_reason: parsed.data.write_off ? parsed.data.write_off_reason : null,
    });
    if (error?.code === "22023") return { error: error.message };
    if (error) return databaseError(error, "Couldn't close this project. Please try again.");
    return { ok: true };
}
