"use server";

import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import type { TaskStatus } from "@/types";
import { PG_ERROR, databaseError, validationError, type ActionState } from "@/lib/forms/action-state";
import { id, toNullable } from "@/lib/schemas/common";
import { todayISO } from "@/lib/money";
import { taskCreateSchema, tasksCompleteSchema, taskStatusSchema, taskUpdateSchema } from "@/lib/schemas/task";

/** The database's own wording for a link it refuses (another project's milestone, a loop of waiting). */
function linkError(error: { code?: string; message?: string }, fallback: string): ActionState {
    const message = error.code === PG_ERROR.CHECK_VIOLATION ? error.message ?? "" : "";
    if (/blocked_by_self/.test(message)) return linkFieldError("blocked_by", "A task can't wait on itself.");
    if (/milestone belongs/i.test(message)) return linkFieldError("milestone_id", message);
    if (/wait on/i.test(message)) return linkFieldError("blocked_by", message);
    return databaseError(error, fallback);
}

const linkFieldError = (field: string, message: string): ActionState => ({
    error: "Please fix the highlighted fields.",
    fieldErrors: { [field]: [/[.!?]$/.test(message) ? message : `${message}.`] },
});

export async function createTask(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = taskCreateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Unauthorized");

    const { milestone_id, blocked_by, ...values } = parsed.data;
    const { error } = await supabase.from("tasks").insert({
        ...values,
        due_date: toNullable(values.due_date),
        milestone_id: toNullable(milestone_id),
        blocked_by: toNullable(blocked_by),
        assignee_id: user.id,
        status: "todo",
        actual_hours: 0,
    });

    if (error) return linkError(error, "Couldn't add this task. Please try again.");
    return { ok: true };
}

export async function updateTask(_prev: ActionState, formData: FormData): Promise<ActionState> {
    const parsed = taskUpdateSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return validationError(parsed.error);
    const { id, project_id, completed_date, due_date, milestone_id, blocked_by, ...values } = parsed.data;

    const supabase = await createClient();
    // A done task keeps the day it was finished (or the day given); reopening it clears that day
    const finished = values.status === "done" ? toNullable(completed_date ?? "") : null;
    const { error } = await supabase
        .from("tasks")
        .update({ ...values, due_date: toNullable(due_date), milestone_id: toNullable(milestone_id), blocked_by: toNullable(blocked_by), ...(values.status === "done" ? (finished ? { completed_date: finished } : {}) : { completed_date: null }) })
        .eq("id", id)
        .eq("project_id", project_id);
    if (error) return linkError(error, "Couldn't save this task. Please try again.");

    if (values.status === "done" && !finished) {
        await supabase.from("tasks").update({ completed_date: todayISO() }).eq("id", id).is("completed_date", null);
    }

    return { ok: true };
}

const taskDeleteSchema = z.object({
    id: id("Task"),
    project_id: id("Project"),
});

export async function deleteTask(formData: FormData): Promise<ActionState> {
    const parsed = taskDeleteSchema.safeParse(Object.fromEntries(formData));
    if (!parsed.success) return { error: "This task couldn't be found." };

    const supabase = await createClient();
    const { error } = await supabase.from("tasks").delete().eq("id", parsed.data.id);
    if (error) return databaseError(error, "Couldn't delete this task. Please try again.");
    return { ok: true };
}

export async function updateTaskStatus(taskId: string, projectId: string, status: TaskStatus): Promise<ActionState> {
    const parsed = z.object({
        taskId: id("Task"),
        projectId: id("Project"),
        status: taskStatusSchema,
    }).safeParse({ taskId, projectId, status });
    if (!parsed.success) return validationError(parsed.error);

    const supabase = await createClient();
    const { error } = await supabase
        .from("tasks")
        .update({ status: parsed.data.status, completed_date: parsed.data.status === "done" ? todayISO() : null })
        .eq("id", parsed.data.taskId);
    if (error) return databaseError(error, "Couldn't update this task. Please try again.");
    return { ok: true };
}

/** Marks several open tasks done on one day: the day the work actually finished, which may be past. */
export async function completeTasks(projectId: string, ids: string[], completedDate: string): Promise<ActionState> {
    const parsed = tasksCompleteSchema.safeParse({ project_id: projectId, ids, completed_date: completedDate });
    if (!parsed.success) return validationError(parsed.error);
    if (parsed.data.completed_date > todayISO()) {
        return { error: "Please fix the highlighted fields.", fieldErrors: { completed_date: ["That day hasn't happened yet"] } };
    }

    const supabase = await createClient();
    const { error } = await supabase
        .from("tasks")
        .update({ status: "done", completed_date: parsed.data.completed_date })
        .eq("project_id", parsed.data.project_id)
        .in("id", parsed.data.ids)
        .neq("status", "done");
    if (error) return databaseError(error, "Couldn't update these tasks. Please try again.");
    return { ok: true };
}
