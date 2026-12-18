"use client";

import { useRetained } from "@/hooks/use-retained";
import { useState } from "react";
import { useFlip } from "@/hooks/use-flip";
import { isTaskOverdue } from "@/lib/helpers/tasks";
import { useServerAction } from "@/hooks/use-server-action";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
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
import { StatusLabel } from "@/components/status-label";
import { CountBadge, headerActionClass, panelClass, SectionTitle, shortDate, MetaLine } from "@/components/workroom";
import type { Invoice, Milestone, Task, TaskStatus } from "@/types";
import { completeTasks, deleteTask, updateTaskStatus } from "@/lib/actions/tasks";
import { MILESTONE_STATE_LABEL, milestoneInvoice, milestoneState, sortMilestones, type MilestoneState } from "@/lib/helpers/milestones";
import { todayISO } from "@/lib/money";
import { FlagTriangleRightIcon, ListChecksIcon, PlusIcon } from "lucide-react";
import { RowActions } from "@/components/row-actions";
import { cn } from "@/lib/utils";
import { Segmented, SegmentCount } from "@/components/segmented";
import { TaskCheck, tickStatus } from "./task-check";
import { TaskForm } from "./task-form";
import { EmptyState } from "@/components/empty-state";

/** Billing moves on after the work: an invoiced or paid milestone's work is simply reached. */
const workState = (state: MilestoneState): MilestoneState => (state === "invoiced" || state === "paid" ? "reached" : state);

// To the quarter hour, as the Time tab shows them: 23.75 h, never rounded to 23.8 here and not there
const hours = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2).replace(/0$/, "")} h`;

/** Open work first, soonest due at the top; finished tasks sink to the bottom. */
const byWork = (a: Task, b: Task) =>
    Number(a.status === "done") - Number(b.status === "done") || (a.due_date || "9999").localeCompare(b.due_date || "9999");

export function ProjectTasks({
    projectId,
    tasks,
    milestones,
    invoices,
    locale,
    startAdding = false,
    onAddClosed,
}: {
    projectId: string;
    tasks: Task[];
    milestones: Milestone[];
    invoices: Invoice[];
    locale: string;
    /** Open the new task form on arrival (from Overview's "Add a task"). */
    startAdding?: boolean;
    onAddClosed?: () => void;
}) {
    const [addOpen, setAddOpenState] = useState(startAdding);
    function setAddOpen(open: boolean) {
        setAddOpenState(open);
        if (!open) onAddClosed?.();
    }
    const [editTask, setEditTask] = useState<Task | null>(null);
    // What the edit dialog shows, kept while it animates closed
    const shownTask = useRetained(editTask);
    const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);
    const deleting = useRetained(deleteTaskId ? tasks.find((task) => task.id === deleteTaskId) ?? null : null);
    const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
    const [actionError, setActionError] = useState<string | null>(null);
    // Select mode: tick several open tasks off at once, on the day they were finished
    const [selecting, setSelecting] = useState(false);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [finishedOn, setFinishedOn] = useState(todayISO());
    const [runDeleteTask, isSubmitting] = useServerAction(deleteTask);
    const [runUpdateTaskStatus] = useServerAction(updateTaskStatus);
    const [runCompleteTasks, isCompleting] = useServerAction(completeTasks);
    const listRef = useFlip<HTMLDivElement>();
    const today = todayISO();

    const filteredTasks = (statusFilter === "all" ? tasks : tasks.filter((t) => t.status === statusFilter)).slice().sort(byWork);
    const todoCount = tasks.filter((t) => t.status === "todo").length;
    const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;
    const doneCount = tasks.filter((t) => t.status === "done").length;
    const openCount = todoCount + inProgressCount;
    const byId = new Map(tasks.map((task) => [task.id, task]));
    const openIds = filteredTasks.filter((task) => task.status !== "done").map((task) => task.id);

    // Grouped by milestone in date order, then the tasks without one
    const known = new Set(milestones.map((m) => m.id));
    const groups = [
        ...sortMilestones(milestones).map((milestone) => ({ milestone, tasks: filteredTasks.filter((task) => task.milestone_id === milestone.id) })),
        { milestone: null, tasks: filteredTasks.filter((task) => !task.milestone_id || !known.has(task.milestone_id)) },
    ]
        .filter((group) => group.tasks.length > 0)
        // Open work first: a group whose shown tasks are all done moves below the rest, in the same date order
        .map((group, index) => ({ group, index, finished: group.tasks.every((task) => task.status === "done") }))
        .sort((a, b) => Number(a.finished) - Number(b.finished) || a.index - b.index)
        .map(({ group }) => group);

    async function handleDelete(id: string) {
        setActionError(null);
        const formData = new FormData();
        formData.set("id", id);
        formData.set("project_id", projectId);
        const result = await runDeleteTask(formData);
        if (result.error) {
            setActionError(result.error);
            return;
        }
        setDeleteTaskId(null);
    }

    async function handleStatusChange(task: Task, newStatus: TaskStatus) {
        setActionError(null);
        const result = await runUpdateTaskStatus(task.id, projectId, newStatus);
        if (result.error) setActionError(result.error);
        return !result.error;
    }

    function toggle(id: string, on: boolean) {
        setSelected((current) => {
            const next = new Set(current);
            if (on) next.add(id);
            else next.delete(id);
            return next;
        });
    }

    function stopSelecting() {
        setSelecting(false);
        setSelected(new Set());
        setActionError(null);
    }

    async function markSelectedDone() {
        setActionError(null);
        const result = await runCompleteTasks(projectId, [...selected], finishedOn);
        if (result.error) setActionError(result.fieldErrors?.completed_date?.[0] ?? result.error);
        else stopSelecting();
    }

    const filters: Array<{ value: TaskStatus | "all"; label: string; count: number }> = [
        { value: "all", label: "All", count: tasks.length },
        { value: "todo", label: "To do", count: todoCount },
        { value: "in_progress", label: "In progress", count: inProgressCount },
        { value: "done", label: "Done", count: doneCount },
    ];
    const allSelected = openIds.length > 0 && openIds.every((id) => selected.has(id));

    return (
        <section aria-labelledby="project-tasks" className={panelClass}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <SectionTitle id="project-tasks">Tasks</SectionTitle>
                    {/* -my-1: the 28px badge centres on the title without making the row taller, so the title sits where it does in every panel */}
                {openCount > 0 && <CountBadge count={openCount} label={openCount === 1 ? "open task" : "open tasks"} className="-my-1" />}
                </div>
                {!selecting && (
                <div className="flex w-full flex-wrap gap-2 *:flex-1 @md:w-auto @md:*:flex-none">
                    {openCount > 1 && (
                        <Button variant="outline" className={cn(headerActionClass, "hidden @md:inline-flex")} onClick={() => setSelecting(true)}>
                            <ListChecksIcon aria-hidden />Select
                        </Button>
                    )}
                    <Dialog open={addOpen} onOpenChange={setAddOpen}>
                        <DialogTrigger asChild>
                            <Button className={headerActionClass}><PlusIcon aria-hidden />Add task</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <TaskForm projectId={projectId} tasks={tasks} milestones={milestones} onDone={() => setAddOpen(false)} />
                        </DialogContent>
                    </Dialog>
                </div>
                )}
            </div>

            {tasks.length > 0 && !selecting && (
                <Segmented
                    label="Show tasks"
                    surface="panel"
                    value={statusFilter}
                    onChange={setStatusFilter}
                    // One line: on a narrow card it scrolls sideways rather than leaving a filter alone on a second row
                    className="mt-3 overflow-x-auto [scrollbar-width:none] max-sm:-mx-2 max-sm:px-2"
                    options={filters.map((filter) => ({
                        value: filter.value,
                        label: <>{filter.label} <SegmentCount>{filter.count}</SegmentCount></>,
                    }))}
                />
            )}

            {selecting && (
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-row bg-wr-soft px-3.5 py-2.5">
                    <label className="flex min-h-11 items-center gap-2.5 text-body font-semibold">
                        <Checkbox
                            checked={allSelected}
                            onCheckedChange={(value) => setSelected(value === true ? new Set(openIds) : new Set())}
                            className="size-5"
                        />
                        {selected.size > 0 ? `${selected.size} selected` : "Select all open"}
                    </label>
                    <label className="flex items-center gap-2 text-body font-semibold">
                        Finished on
                        <Input type="date" value={finishedOn} max={today} onChange={(event) => setFinishedOn(event.target.value)} className="h-10 w-auto" />
                    </label>
                    <div className="ml-auto flex gap-2">
                        <Button variant="outline" className="h-10 rounded-control" onClick={stopSelecting}>Cancel</Button>
                        <Button className="h-10 rounded-control" disabled={selected.size === 0 || isCompleting} pending={isCompleting} onClick={markSelectedDone}>
                            Mark {selected.size > 0 ? selected.size : ""} done
                        </Button>
                    </div>
                </div>
            )}

            {actionError && !deleteTaskId && (
                <p className="mt-2 text-meta text-destructive" role="alert">{actionError}</p>
            )}

            {filteredTasks.length === 0 ? (
                <EmptyState size="compact" art={tasks.length === 0 ? "tasks" : "search"} title={tasks.length === 0 ? "No tasks yet" : "No tasks with this status"}>
                    {tasks.length === 0 ? "Add the first step of the work. Progress fills in as you tick tasks off." : "Pick another filter to see the rest."}
                </EmptyState>
            ) : (
                <div ref={listRef} className="mt-1">
                    {groups.map(({ milestone, tasks: groupTasks }) => {
                        const state = milestone ? milestoneState(milestone, milestoneInvoice(milestone.id, invoices), today) : null;
                        // Counted over the whole group, not just what the status filter shows
                        const all = tasks.filter((task) => milestone ? task.milestone_id === milestone.id : !task.milestone_id || !known.has(task.milestone_id));
                        const showHeader = groups.length > 1 || !!milestone;
                        return (
                            <section key={milestone?.id ?? "none"} aria-label={milestone ? milestone.title : "No milestone"} className="mt-6 first:mt-2">
                                {/* Headings only when the list is actually split: one "No milestone" group needs none.
                                    Each group opens on a stone band, so the eye finds where a phase starts. */}
                                {showHeader && (
                                    <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 rounded-row bg-wr-tile px-3.5 py-2.5 sm:flex">
                                        <FlagTriangleRightIcon className={cn("size-4 shrink-0", milestone ? "text-primary" : "text-muted-foreground")} aria-hidden />
                                        <h3 className="col-span-2 text-title font-bold">{milestone ? milestone.title : "No milestone"}</h3>
                                        {milestone && state && (
                                            <MetaLine className="col-start-2 text-meta font-medium text-muted-foreground">
                                                {/* A reached milestone shows the day it was reached, as Milestones and the Overview do */}
                                                {(milestone.reached_on ?? milestone.due_date) && <span className={cn("whitespace-nowrap", state === "overdue" && "text-wr-late")}>{milestone.reached_on ? shortDate(milestone.reached_on, locale, today) : `Due ${shortDate(milestone.due_date!, locale, today)}`}</span>}
                                                {/* The work's state only: whether the milestone is invoiced or paid belongs to Milestones, not the task list */}
                                                <StatusLabel label={MILESTONE_STATE_LABEL[workState(state)]} tone={state === "overdue" ? "late" : workState(state) === "reached" ? "going" : "quiet"} />
                                            </MetaLine>
                                        )}
                                        <span className="col-start-3 justify-self-end text-meta font-semibold whitespace-nowrap sm:ml-auto text-muted-foreground tabular-nums">
                                            {all.filter((task) => task.status === "done").length} of {all.length} done
                                        </span>
                                    </div>
                                )}
                                <ul>
                                    {groupTasks.map((task) => (
                                        <TaskRow
                                            key={task.id}
                                            task={task}
                                            blocker={task.blocked_by ? byId.get(task.blocked_by) ?? null : null}
                                            locale={locale}
                                            today={today}
                                            indented={showHeader}
                                            selecting={selecting}
                                            selected={selected.has(task.id)}
                                            onSelect={(on) => toggle(task.id, on)}
                                            onToggle={(next) => handleStatusChange(task, tickStatus(task, next))}
                                            onEdit={() => setEditTask(task)}
                                            onDelete={() => setDeleteTaskId(task.id)}
                                        />
                                    ))}
                                </ul>
                            </section>
                        );
                    })}
                </div>
            )}

            {/* Edit task dialog */}
            <Dialog open={!!editTask} onOpenChange={(open) => !open && setEditTask(null)}>
                <DialogContent>
                    {shownTask && (
                        <TaskForm key={shownTask.id} projectId={projectId} task={shownTask} tasks={tasks} milestones={milestones} onDone={() => setEditTask(null)} />
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete confirmation */}
            <AlertDialog open={!!deleteTaskId} onOpenChange={(open) => {
                if (!open) {
                    setDeleteTaskId(null);
                    setActionError(null);
                }
            }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete this task?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {deleting ? <>&ldquo;{deleting.title}&rdquo; is removed for good, and the progress is worked out again without it.</> : "It's removed for good."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {actionError && <p className="text-body text-destructive" role="alert">{actionError}</p>}
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setDeleteTaskId(null)}>Keep it</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                if (deleteTaskId) handleDelete(deleteTaskId);
                            }}
                            disabled={isSubmitting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {isSubmitting ? "Deleting…" : "Delete task"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </section>
    );
}

function TaskRow({ task, blocker, locale, today, indented, selecting, selected, onSelect, onToggle, onEdit, onDelete }: {
    task: Task;
    blocker: Task | null;
    locale: string;
    today: string;
    indented: boolean;
    selecting: boolean;
    selected: boolean;
    onSelect: (on: boolean) => void;
    onToggle: (done: boolean) => Promise<boolean>;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const done = task.status === "done";
    const overdue = isTaskOverdue(task, today);
    const waiting = !done && blocker && blocker.status !== "done";
    // The task it waits on is due after it: one of the two dates has to move
    const conflict = waiting && !!task.due_date && !!blocker.due_date && blocker.due_date > task.due_date;
    const facts = [
        task.status === "in_progress" ? "In progress" : null,
        !done && task.priority === "high" ? "High priority" : null,
        Number(task.estimated_hours) > 0 ? hours(Number(task.estimated_hours)) : null,
    ].filter((fact): fact is string => Boolean(fact));

    return (
        <li
            data-flip={task.id}
            className={cn(
                "grid items-center gap-x-3.5 gap-y-1 border-t py-3.5 first:border-t-0",
                indented && "pl-2 pr-0 @sm:px-3.5",
                selecting
                    ? "grid-cols-[24px_minmax(0,1fr)] @md:grid-cols-[24px_minmax(0,1fr)_auto]"
                    : "grid-cols-[24px_minmax(0,1fr)_auto] @md:grid-cols-[24px_minmax(0,1fr)_auto_auto]"
            )}
        >
            {selecting ? (
                done ? (
                    <span className="size-6" aria-hidden />
                ) : (
                    <span className="grid size-6 place-items-center">
                        <Checkbox checked={selected} onCheckedChange={(value) => onSelect(value === true)} aria-label={`Select ${task.title}`} className="size-5" />
                    </span>
                )
            ) : (
                <TaskCheck title={task.title} done={done} onToggle={onToggle} />
            )}
            <div className="min-w-0">
                <p className={cn("truncate text-title font-bold", done && "text-muted-foreground line-through decoration-border")}>{task.title}</p>
                {/* What it waits on gets its own line: squeezed in beside the facts it was cut to "Waits o…" */}
                {waiting && (
                    <p className={cn("truncate text-meta font-medium text-muted-foreground", conflict && "font-semibold text-foreground")}>
                        Waits on {blocker.title}
                        {conflict && blocker.due_date ? `, due ${shortDate(blocker.due_date, locale, today)}, after this` : ""}
                    </p>
                )}
                {(facts.length > 0 || task.description) && (
                    <MetaLine className="text-meta font-medium text-muted-foreground">
                        {facts.map((fact) => <span key={fact} className="shrink-0 whitespace-nowrap">{fact}</span>)}
                        {task.description && <span className="truncate">{task.description}</span>}
                    </MetaLine>
                )}
            </div>
            <span className={cn("col-start-2 col-span-2 text-left text-meta font-semibold whitespace-nowrap @md:col-start-auto @md:col-span-1 @md:text-right @md:text-body", done ? "text-muted-foreground" : overdue ? "text-wr-late" : "")}>
                {done
                    ? task.completed_date ? `Done ${shortDate(task.completed_date, locale, today)}` : "Done"
                    : task.due_date ? `${overdue ? "Overdue since" : "Due"} ${shortDate(task.due_date, locale, today)}` : "No due date"}
            </span>
            {!selecting && (
                <div className="col-start-3 row-start-1 @md:col-start-auto @md:row-start-auto">
                    {/* Narrow cards: one menu beside the title, so a task stays readable and delete is never a stray tap */}
                    <RowActions name={task.title} onEdit={onEdit} onDelete={onDelete} />
                </div>
            )}
        </li>
    );
}
