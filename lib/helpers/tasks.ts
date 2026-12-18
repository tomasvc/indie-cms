import { todayISO } from "@/lib/money";

type TaskTiming = { status: string; due_date?: string | null };

export function isTaskDone(task: { status: string }) {
    return task.status === "done";
}

/** A dated task past its day. Narrows the type, since only a task with a due date can be overdue. */
export function isTaskOverdue<T extends TaskTiming>(task: T, today = todayISO()): task is T & { due_date: string } {
    return !isTaskDone(task) && !!task.due_date && task.due_date.slice(0, 10) < today;
}
