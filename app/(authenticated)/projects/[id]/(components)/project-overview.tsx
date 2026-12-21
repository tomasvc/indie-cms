"use client";

import { DialogExit } from "@/components/dialog-exit";
import { useId, useState } from "react";
import { addMonths, addWeeks, format, parseISO } from "date-fns";
import { useFlip } from "@/hooks/use-flip";
import Link from "next/link";
import { ChevronDownIcon, ClockIcon, FileUpIcon, ListChecksIcon, MailIcon, PencilIcon, PhoneIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { clientName, CountBadge, FactRow, MetaLine, money, panelClass, SectionTitle, shortDate } from "@/components/workroom";
import { useServerAction } from "@/hooks/use-server-action";
import { updateProjectDueDate } from "@/lib/actions/projects";
import { updateTaskStatus } from "@/lib/actions/tasks";
import { expenseTally, feeMargin, rebilledByInvoice } from "@/lib/helpers/expenses";
import { feeTally, invoiceFeeNet, isBilled, invoiceRef } from "@/lib/helpers/invoices";
import { readSchedule, type NextMilestonePace, type Verdict } from "@/lib/helpers/milestones";
import { isTaskDone, isTaskOverdue } from "@/lib/helpers/tasks";
import { unbilledAmount } from "@/lib/helpers/time-entries";
import { currencyOf, daysBetween, moneyEntries, sumByCurrency, todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { AppEvent, Client, Expense, Invoice, Milestone, Note, Project, Task, TimeEntry } from "@/types";
import { NotesLog } from "@/components/notes-log";
import { nextInvoice, nextInvoiceLabel, NextInvoiceText } from "./next-invoice";
import { TaskCheck, tickStatus } from "./task-check";
import { ProjectScope } from "./project-scope";
import { ProjectMilestones } from "./project-milestones";
import { ProjectHistory } from "./project-history";
import { InvoiceFeeDialog } from "./invoice-fee-dialog";
import { EmptyState } from "@/components/empty-state";
import { MoneyStack } from "@/components/money-stack";

const TASK_LIMIT = 5;
const ENTRY_LIMIT = 4;

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
// To the quarter hour, as the Time tab shows them: 23.75 h, never rounded to 23.8 here and not there
const hours = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2).replace(/0$/, "")} h`;

/**
 * The project sheet: the schedule across the page first (where the work stands, and the money that
 * is waiting on it), then milestones, scope, tasks and time beside the money and the client. Every
 * block links on to its own tab for the full list.
 */
export function ProjectOverview({ project, client, tasks, timeEntries, expenses, invoices, milestones, events, notes, locale }: {
    project: Project;
    client: Client | null;
    tasks: Task[];
    timeEntries: TimeEntry[];
    expenses: Expense[];
    invoices: Invoice[];
    milestones: Milestone[];
    events: AppEvent[];
    notes: Note[];
    locale: string;
}) {
    const today = todayISO();
    const currency = project.currency || "USD";
    const date = (iso: string) => shortDate(iso, locale, today);
    const start = project.start_date?.slice(0, 10) ?? null;
    const due = project.due_date?.slice(0, 10) ?? null;
    const completed = project.status === "completed";

    // Is the work keeping pace? The next milestone leads when there is one; otherwise the work done
    // (estimate-weighted, from the database) is compared with the share of the dates gone by
    const progress = project.progress;
    const { verdict, timeUsed, next } = readSchedule({ today, start, due, completed, progress, milestones, tasks, invoices });
    // A verdict that says something is wrong also says why, in the same numbers the bars show
    const pct = (n: number) => `${Math.round(n)}%`;
    const completedOn = completed ? project.completed_date?.slice(0, 10) ?? null : null;
    // The verdict can come from the next milestone while the bars show the whole project: say which
    const fromMilestone = !!next && (verdict?.label === "At risk" || verdict?.label === "Milestone overdue");
    const finishedBy = completedOn && due ? daysBetween(due, completedOn) : null;
    const reason = completed
        ? finishedBy === null ? null
            : finishedBy < 0 ? `Finished ${days(-finishedBy)} after the due date`
                : finishedBy === 0 ? "Finished on the due date" : `Finished ${days(finishedBy)} early`
        : verdict?.tone !== "late" ? null
            : verdict.label === "At risk" && next && next.workDone !== null && next.timeUsed !== null
                ? `Next milestone, ${next.milestone.title}: ${pct(next.workDone)} of its work done, ${pct(next.timeUsed)} of its time gone`
                : verdict.label === "Behind schedule" && progress !== null && timeUsed !== null
                    ? `${pct(progress)} of the work done, ${pct(timeUsed)} of the time gone`
                    : null;
    // Hours against the estimate: the third measure of the same work, beside the dates and the progress
    const logged = timeEntries.reduce((sum, entry) => sum + Number(entry.hours), 0);
    const estimate = Number(project.estimated_hours ?? 0);
    // Nothing logged yet says nothing ("0%"), so the bar waits for the first entry
    const hoursUsed = estimate > 0 && logged > 0 ? (logged / estimate) * 100 : null;
    // The Schedule draws its bars only once it has a date; then Time needn't draw the same measure again
    const hoursInSchedule = hoursUsed !== null && (!!start || !!due);

    // What each bar measures, told in this project's own numbers so the figure can be checked
    const span = start && due ? Math.max(1, daysBetween(due, start)) : null;
    const gone = start && span !== null ? Math.min(span, Math.max(0, daysBetween(today, start))) : null;
    const estimates = tasks.map((task) => Number(task.estimated_hours) || 0);
    const doneTasks = tasks.filter(isTaskDone).length;
    const unestimated = estimates.filter((value) => !(value > 0)).length;
    const taskHours = estimates.reduce((sum, value) => sum + value, 0);
    const doneHours = tasks.reduce((sum, task, index) => sum + (isTaskDone(task) ? estimates[index] : 0), 0);
    const explain = {
        time: completed
            ? "The project is finished, so all of its time is used."
            : gone !== null && span !== null && start && due
                ? `${gone} of the ${span} days from ${date(start)} to ${date(due)} have passed.`
                : null,
        work: tasks.length === 0 ? null
            : taskHours === 0
                ? `${doneTasks} of ${tasks.length} tasks are done. None has an estimate, so each counts the same.`
                : `${doneTasks} of ${tasks.length} tasks are done, weighted by their estimates: ${hours(doneHours)} of ${hours(taskHours)}.${unestimated > 0 ? ` A task without an estimate counts as an average one.` : ""}`,
        hours: hoursUsed === null ? null
            : `${hours(logged)} logged against the ${hours(estimate)} estimate${logged > estimate ? `, ${hours(logged - estimate)} over` : ""}.`,
    };

    // The money waiting on the work: a milestone reached but not yet invoiced, else hourly time not invoiced
    const m = (amount: number) => money(amount, currency, locale);
    const isHourly = project.billing_type === "hourly";
    const unbilledTime = isHourly ? unbilledAmount(timeEntries) : 0;
    const waiting = nextInvoice(project, milestones, invoices, timeEntries, today);
    const nextStep = waiting ? {
        text: <NextInvoiceText next={waiting} m={m} date={date} />,
        href: waiting.href,
        action: nextInvoiceLabel(waiting, m),
    } : null;

    // On a narrow page the Money column comes last, far down: the two figures that matter ride along here
    const fee = Number(project.value ?? 0);
    const left = !isHourly && fee > 0 ? feeTally(project, invoices, rebilledByInvoice(expenses)).left : null;
    const glance = left !== null
        ? [<span key="fee">Fee {m(fee)}</span>, <span key="left" className={cn(left > 0 && "font-bold text-primary")}>{left > 0 ? `${m(left)} left to invoice` : "All invoiced"}</span>]
        : null;

    // Hourly work is read by its hours and its unbilled value, not by a fee: its own line of facts
    const monthStart = `${today.slice(0, 7)}-01`;
    const firstLogged = timeEntries.reduce<string | null>((earliest, entry) => (!earliest || entry.entry_date < earliest ? entry.entry_date : earliest), null);
    // Work logged before the project "started" means the start date is wrong, and every bar with it
    const loggedEarly = start && firstLogged && firstLogged < start ? date(firstLogged) : null;
    const lastLogged = timeEntries.reduce<string | null>((latest, entry) => (!latest || entry.entry_date > latest ? entry.entry_date : latest), null);
    const hourlyFacts = isHourly ? {
        month: timeEntries.filter((entry) => entry.entry_date >= monthStart).reduce((sum, entry) => sum + Number(entry.hours), 0),
        unbilled: m(unbilledTime),
        hasUnbilled: unbilledTime > 0,
        last: lastLogged ? date(lastLogged) : "Nothing yet",
    } : null;
    // A project with nothing planned yet gets one-line prompts, not a stack of illustrated empty panels
    const bare = !completed && milestones.length === 0 && tasks.length === 0;

    return (
        <div className="flex flex-col gap-4 @4xl/page:gap-5">
            <Schedule
                projectId={project.id}
                start={start}
                due={due}
                completedOn={completedOn}
                completed={completed}
                today={today}
                timeUsed={timeUsed}
                progress={progress}
                verdict={verdict}
                reason={reason}
                fromMilestone={fromMilestone}
                hoursUsed={hoursUsed}
                explain={explain}
                hourly={hourlyFacts}
                next={next}
                nextStep={nextStep}
                glance={glance}
                loggedEarly={loggedEarly}
                date={date}
            />

            <div className="grid items-start gap-4 @4xl/page:grid-cols-[minmax(0,1fr)_19rem] @4xl/page:gap-6">
                <div className="flex min-w-0 flex-col gap-4 @4xl/page:gap-5">
                    {/* Hourly work runs on its log, so the time comes first; a fee runs on its milestones */}
                    {isHourly && <TimePanel project={project} entries={timeEntries} invoices={invoices} date={date} barInSchedule={hoursInSchedule} />}
                    <ProjectMilestones project={project} milestones={milestones} tasks={tasks} invoices={invoices} locale={locale} quietEmpty={bare} />
                    <ProjectScope project={project} />
                    <TasksPanel projectId={project.id} tasks={tasks} date={date} today={today} completed={completed} quietEmpty={bare} />
                    {!isHourly && <TimePanel project={project} entries={timeEntries} invoices={invoices} date={date} barInSchedule={hoursInSchedule} />}
                    <NotesLog notes={notes} subject={{ projectId: project.id, clientId: project.client_id }} locale={locale} />
                    <ProjectHistory project={project} events={events} locale={locale} />
                </div>
                <MoneyAndClient quietAction={!!nextStep} project={project} client={client} invoices={invoices} timeEntries={timeEntries} expenses={expenses} milestones={milestones} currency={currency} locale={locale} />
            </div>
        </div>
    );
}

/**
 * Where the project stands against its dates, in plain terms: when it started, when it's due, how
 * long is left, and two bars that compare the time gone by with the work done.
 */
function Schedule({ projectId, start, due, completedOn, completed, today, timeUsed, progress, verdict, reason, fromMilestone, hoursUsed, explain, hourly, next, nextStep, glance, loggedEarly, date }: {
    projectId: string;
    start: string | null;
    due: string | null;
    completedOn: string | null;
    completed: boolean;
    today: string;
    timeUsed: number | null;
    progress: number | null;
    verdict: Verdict | null;
    /** Why a late verdict is late, in the bars' own numbers. */
    reason: string | null;
    /** The verdict reads the next milestone, so the bars are labelled as the whole project's. */
    fromMilestone: boolean;
    /** Hours logged as a share of the estimate; null without an estimate. */
    hoursUsed: number | null;
    /** One line per bar on what it measures, in this project's numbers. */
    explain: { time: string | null; work: string | null; hours: string | null };
    hourly: { month: number; unbilled: string; hasUnbilled: boolean; last: string } | null;
    next: NextMilestonePace | null;
    /** The money the work is waiting on, and the action that bills it. */
    nextStep: { text: React.ReactNode; href: string; action: string } | null;
    /** The fee and what's left of it, for narrow pages where the Money column sits far below. */
    glance: React.ReactNode[] | null;
    /** The first time entry, when it falls before the start date. */
    loggedEarly: string | null;
    date: (iso: string) => string;
}) {
    const [explaining, setExplaining] = useState(false);
    const explainId = useId();
    const late = !completed && !!due && today > due;
    // A finished project's time is all gone by definition, and its work at 100% is said by "Completed"
    const showTime = timeUsed !== null && !completed;
    const showWork = progress !== null && !(completed && progress >= 100);
    // Only the bars that are actually on screen get a line
    const lines = [
        showTime && explain.time ? { label: "Time gone", text: explain.time } : null,
        showWork && explain.work ? { label: "Work done", text: explain.work } : null,
        hoursUsed !== null && explain.hours ? { label: "Hours used", text: explain.hours } : null,
    ].filter((line): line is { label: string; text: string } => line !== null);
    const left = due ? daysBetween(due, today) : null;
    // The glance only shows on narrow pages, so the wide layout splits only for the next milestone or the strip
    const aside = !!next || !!nextStep || !!glance;
    // A finished project never counts down: it says when it finished, even before that date is recorded
    const third = completed
        ? { label: "Completed", value: completedOn ? date(completedOn) : "Date not set" }
        : left === null
            ? null
            : late
                ? { label: "Overdue by", value: days(-left), late: true }
                : { label: "Time left", value: left === 0 ? "Due today" : days(left) };

    return (
        <section aria-labelledby="schedule-title" aria-describedby={verdict ? "schedule-verdict" : undefined} className={cn(panelClass, "pb-5 @2xl/page:pb-6")}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <SectionTitle id="schedule-title">Schedule</SectionTitle>
                {verdict && (
                    <p id="schedule-verdict" className={cn("text-title font-bold", verdict.tone === "late" ? "text-wr-late" : "text-primary")}>
                        {verdict.label}
                        {reason && <span className="sr-only">: {reason}</span>}
                    </p>
                )}
            </div>
            {reason && <p className="mt-1 text-meta font-medium text-muted-foreground" aria-hidden>{reason}</p>}
            {/* On a wide panel the facts and bars keep a readable width (75% against 65% is read at a glance,
                not across the screen), and what's next sits beside them instead of under them */}
            <div className={cn(aside && "@4xl:grid @4xl:grid-cols-[minmax(0,40rem)_minmax(15rem,1fr)] @4xl:gap-x-10")}>
            <div className="min-w-0 @4xl:max-w-[40rem]">
            {hourly && (
                <dl className="mt-3 grid grid-cols-3 gap-x-4">
                    <ScheduleFact label="This month" value={hours(hourly.month)} />
                    <ScheduleFact label="Not invoiced" value={hourly.unbilled} accent={hourly.hasUnbilled} />
                    <ScheduleFact label="Last logged" value={hourly.last} />
                </dl>
            )}
            {!start && !due ? (
                <p className={cn("text-body font-medium text-muted-foreground", hourly ? "mt-4" : "mt-2")}>
                    Add a start and due date to see how the work keeps pace.{" "}
                    {/* The due date is the one that matters most, so it's set right here; both dates on the edit page */}
                    {!completed && (
                        <>
                            <DueDatePopover projectId={projectId} due={null} today={today} date={date}>
                                <button type="button" className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                                    Set a due date
                                </button>
                            </DueDatePopover>
                            {" or "}
                        </>
                    )}
                    <Link href={`/projects/${projectId}/edit`} className="font-semibold text-primary underline-offset-4 hover:underline">
                        {completed ? "Add dates" : "add both dates"}
                    </Link>
                </p>
            ) : (
                <>
                    <dl className={cn("grid grid-cols-3 gap-x-4", hourly ? "mt-4 border-t pt-3.5" : "mt-3")}>
                        <ScheduleFact label="Started" value={start ? date(start) : "Not set"} />
                        <ScheduleFact
                            label="Due"
                            value={due ? date(due) : "Not set"}
                            late={late}
                            renderValue={!completed ? (value) => (
                                <DueDatePopover projectId={projectId} due={due} today={today} date={date}>
                                    <button
                                        type="button"
                                        aria-label={`Change due date (${value})`}
                                        className="group -mx-1 inline-flex items-center gap-1.5 rounded-sm px-1 underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none max-sm:-my-2.5 max-sm:min-h-11 pointer-coarse:-my-2.5 pointer-coarse:min-h-11"
                                    >
                                        <span>{value}</span>
                                        <PencilIcon className="size-3.5 text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100" aria-hidden />
                                    </button>
                                </DueDatePopover>
                            ) : undefined}
                        />
                        {third && <ScheduleFact label={third.label} value={third.value} late={"late" in third && third.late} />}
                    </dl>
                    {loggedEarly && (
                        <p className="mt-2 text-meta font-medium text-muted-foreground">
                            Time was logged from {loggedEarly}, before the start date.{" "}
                            <Link href={`/projects/${projectId}/edit`} className="font-semibold text-primary underline-offset-4 hover:underline">Change dates</Link>
                        </p>
                    )}
                    <div className={cn("grid gap-3", (showTime || showWork || hoursUsed !== null || (progress === null && due && !completed)) && "mt-5")}>
                        {fromMilestone && <p className="-mb-1 text-meta font-semibold text-muted-foreground">Whole project</p>}
                        {showTime && timeUsed !== null && (
                            <PaceBar label="Time gone" value={Math.round(timeUsed)} barClass={late ? "bg-wr-late" : "bg-muted-foreground/45"} />
                        )}
                        {showWork && progress !== null ? (
                            <PaceBar label="Work done" value={progress} barClass="bg-primary" />
                        ) : null}
                        {hoursUsed !== null && (
                            <PaceBar label="Hours used" value={Math.round(hoursUsed)} barClass={hoursUsed > 100 ? "bg-wr-late" : "bg-primary/50"} />
                        )}
                        {/* Without a due date there is no time gone to compare against */}
                        {progress === null && due && !completed && (
                            <p className="text-meta font-medium text-muted-foreground">
                                Add tasks to compare the work done with the time gone.
                            </p>
                        )}
                    </div>
                    {lines.length > 0 && (
                        <div className="hidden @md:block">
                            {/* Shut by default: the bars are read every visit, what they measure is learned once */}
                            <button
                                type="button"
                                onClick={() => setExplaining((open) => !open)}
                                aria-expanded={explaining}
                                aria-controls={explainId}
                                className="-mx-1 mt-1.5 -mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-control px-1 text-meta font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                How these are measured
                                <ChevronDownIcon className={cn("size-3.5 transition-transform duration-200 ease-arrive motion-reduce:transition-none", explaining && "rotate-180")} aria-hidden />
                            </button>
                            <dl id={explainId} hidden={!explaining} className="mt-2 grid max-w-prose gap-1.5 text-meta font-medium text-muted-foreground animate-enter">
                                {lines.map((line) => (
                                    <div key={line.label}>
                                        <dt className="inline font-semibold text-foreground">{line.label}: </dt>
                                        <dd className="inline">{line.text}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>
                    )}
                </>
            )}
            </div>
            {aside && (
            <div className="min-w-0 @4xl:mt-3 @4xl:self-start @4xl:border-l @4xl:pl-8">
            {next && <NextMilestone next={next} today={today} date={date} />}
            {glance && (
                <p className="mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t pt-2 text-body font-semibold tabular-nums @4xl/page:hidden">
                    <MetaLine>{glance}</MetaLine>
                    <a href="#money-title" className="-mr-2 inline-flex min-h-11 items-center px-2 text-meta font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Money</a>
                </p>
            )}
            {nextStep && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 rounded-row bg-wr-soft py-2.5 pr-2.5 pl-3.5 @4xl:first:mt-0">
                    <p className="min-w-0 flex-1 basis-56 text-body font-medium">{nextStep.text}</p>
                    <Button asChild variant="outline" className="h-11 rounded-control bg-card @4xl/page:h-10">
                        <Link href={nextStep.href}><FileUpIcon aria-hidden />{nextStep.action}</Link>
                    </Button>
                </div>
            )}
            </div>
            )}
            </div>
        </section>
    );
}

/** The milestone the work is heading for: when it's due, and how much of its work is done. */
function NextMilestone({ next, today, date }: { next: NextMilestonePace; today: string; date: (iso: string) => string }) {
    const { milestone, state, taskCount, openTasks } = next;
    const overdue = state === "overdue";
    const left = milestone.due_date ? daysBetween(milestone.due_date, today) : null;
    return (
        <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t pt-3.5 text-body font-semibold @4xl:mt-0 @4xl:flex-col @4xl:border-t-0 @4xl:pt-0">
            <span className="text-muted-foreground">Next milestone</span>
            <MetaLine className="min-w-0">
                <span className="truncate font-bold">{milestone.title}</span>
                {milestone.due_date && (
                    <span className={cn("shrink-0 whitespace-nowrap", overdue && "text-wr-late")}>
                        {overdue ? `${days(-(left ?? 0))} late` : left === 0 ? "Due today" : `${date(milestone.due_date)}, in ${days(left ?? 0)}`}
                    </span>
                )}
                {/* Gives way first: on a narrow card the milestone's name keeps the room (the Tasks panel has the count) */}
                {taskCount > 0 && (
                    <span className="shrink-0 whitespace-nowrap font-medium text-muted-foreground tabular-nums @max-md:hidden">
                        {openTasks === 0 ? "All tasks done" : `${taskCount - openTasks} of ${taskCount} ${taskCount === 1 ? "task" : "tasks"} done`}
                    </span>
                )}
            </MetaLine>
        </p>
    );
}


const DUE_SHIFTS = [
    { label: "1 week", shift: (d: Date) => addWeeks(d, 1) },
    { label: "2 weeks", shift: (d: Date) => addWeeks(d, 2) },
    { label: "1 month", shift: (d: Date) => addMonths(d, 1) },
];

/**
 * Changes the project's due date in place, without a dialog for one value. An exact date goes in the
 * field and is saved with Save. The shifts are the common case, a deadline moving out, and save at
 * once: counted from the due date while it's ahead, from today once it has passed or isn't set
 * (a week past an overdue date is rarely what's meant).
 */
function DueDatePopover({ projectId, due, today, date, children }: {
    projectId: string;
    due: string | null;
    today: string;
    date: (iso: string) => string;
    /** The trigger. */
    children: React.ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(due ?? "");
    const [error, setError] = useState<string | null>(null);
    const [runUpdateDue, isSaving] = useServerAction(updateProjectDueDate);
    const fieldId = useId();
    const fromDue = !!due && due >= today;
    const base = parseISO(fromDue ? due! : today);
    const shifts = DUE_SHIFTS.map(({ label, shift }) => ({ label, to: format(shift(base), "yyyy-MM-dd") }));

    function handleOpenChange(next: boolean) {
        if (next) {
            setDraft(due ?? "");
            setError(null);
        }
        setOpen(next);
    }

    async function save(next: string | null) {
        setError(null);
        const result = await runUpdateDue(projectId, next);
        if (result.error) {
            setError(result.error);
            return;
        }
        setOpen(false);
    }

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>{children}</PopoverTrigger>
            <PopoverContent
                align="start"
                tabIndex={-1}
                className="w-[min(18rem,calc(100vw-1rem))] p-4"
                onOpenAutoFocus={(event) => {
                    // On touch screens focusing the date field opens the system date picker straight over the
                    // popover; focus the popover instead, so the shifts show and the field opens when tapped
                    if (!window.matchMedia("(pointer: coarse)").matches) return;
                    event.preventDefault();
                    (event.currentTarget as HTMLElement).focus({ preventScroll: true });
                }}
            >
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (draft && draft !== due) save(draft);
                    }}
                    className="grid gap-3"
                >
                    <label htmlFor={fieldId} className="text-meta font-semibold text-muted-foreground">
                        Due date
                    </label>
                    <Input id={fieldId} type="date" value={draft} onChange={(event) => setDraft(event.target.value)} className="h-11" />
                    <div role="group" aria-label={fromDue ? "Push the due date back" : "Set the due date from today"} className="grid grid-cols-3 gap-1.5">
                        <span className="col-span-3 text-meta font-semibold text-muted-foreground">{fromDue ? "Push back" : "Due in"}</span>
                        {shifts.map(({ label, to }) => (
                            <Button
                                key={label}
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isSaving}
                                onClick={() => save(to)}
                                aria-label={`${fromDue ? `Push back ${label}` : `Due in ${label}`}, to ${date(to)}`}
                                title={date(to)}
                                className="tabular-nums pointer-coarse:h-11"
                            >
                                {fromDue ? `+${label}` : label}
                            </Button>
                        ))}
                    </div>
                    {error && <p className="text-meta text-destructive" role="alert">{error}</p>}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                        {due ? (
                            <Button type="button" variant="ghost" disabled={isSaving} onClick={() => save(null)}>
                                Clear
                            </Button>
                        ) : <span />}
                        <Button type="submit" disabled={isSaving || !draft || draft === due} pending={isSaving}>Save</Button>
                    </div>
                </form>
            </PopoverContent>
        </Popover>
    );
}
function ScheduleFact({ label, value, late, accent, renderValue }: { label: string; value: string; late?: boolean; accent?: boolean; renderValue?: (value: string) => React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-meta font-medium text-muted-foreground">{label}</dt>
            <dd className={cn("mt-0.5 text-title font-bold whitespace-nowrap tabular-nums", late && "text-wr-late", accent && "text-primary")}>
                {renderValue ? renderValue(value) : value}
            </dd>
        </div>
    );
}

function PaceBar({ label, value, barClass }: { label: string; value: number; barClass: string }) {
    return (
        <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_2.75rem] items-center gap-3">
            <span className="text-body font-semibold">{label}</span>
            <div className="h-2 overflow-hidden rounded-full bg-border" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={Math.max(100, value)}>
                {/* Past 100% (hours over the estimate) the bar is full and the figure says by how much */}
                <div className={cn("h-full rounded-full", barClass)} style={{ width: `${Math.min(100, value)}%` }} />
            </div>
            <span className="text-right text-body font-semibold tabular-nums">{value}%</span>
        </div>
    );
}

function TasksPanel({ projectId, tasks, date, today, completed, quietEmpty }: { projectId: string; tasks: Task[]; date: (iso: string) => string; today: string; completed: boolean; quietEmpty: boolean }) {
    const [runUpdateTaskStatus] = useServerAction(updateTaskStatus);
    const [error, setError] = useState<string | null>(null);
    const listRef = useFlip<HTMLUListElement>();
    const open = tasks.filter((task) => !isTaskDone(task)).sort((a, b) => (a.due_date || "9999").localeCompare(b.due_date || "9999"));
    const done = tasks.filter(isTaskDone).sort((a, b) => (b.completed_date ?? "").localeCompare(a.completed_date ?? ""));
    const shown = [...open, ...done].slice(0, TASK_LIMIT);

    async function toggle(task: Task, done: boolean) {
        setError(null);
        const result = await runUpdateTaskStatus(task.id, projectId, tickStatus(task, done));
        if (result.error) setError(result.error);
        return !result.error;
    }

    return (
        <section aria-labelledby="tasks-title" className={panelClass}>
            <div className="flex items-center gap-2.5">
                <SectionTitle id="tasks-title">Tasks</SectionTitle>
                {/* -my-1: the 28px badge centres on the title without making the row taller, so the title sits where it does in every panel */}
                {open.length > 0 && <CountBadge count={open.length} label={open.length === 1 ? "open task" : "open tasks"} className="-my-1" />}
                {tasks.length > 0 && <p className="ml-auto text-meta font-medium text-muted-foreground tabular-nums">{done.length} of {tasks.length} done</p>}
            </div>
            {error && <p className="mt-2 text-meta text-destructive" role="alert">{error}</p>}
            {shown.length === 0 ? (
                completed
                    // A finished project isn't asking to be planned: one quiet line, not an invitation
                    ? <p className="mt-2 mb-1 text-body font-medium text-muted-foreground">No tasks were tracked on this project.</p>
                    : quietEmpty
                        ? <p className="mt-2 mb-1 max-w-prose text-body font-medium text-muted-foreground">No tasks yet. Progress fills in as you tick them off.</p>
                        : <EmptyState size="compact" art="tasks" title="No tasks yet">Add the first step of the work. Progress fills in as you tick tasks off.</EmptyState>
            ) : (
                <ul ref={listRef} className="mt-1">
                    {shown.map((task) => {
                        const isDone = isTaskDone(task);
                        const overdue = isTaskOverdue(task, today);
                        return (
                            <li key={task.id} data-flip={task.id} className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3.5 border-t py-3.5 first:border-t-0">
                                <TaskCheck title={task.title} done={isDone} onToggle={(next) => toggle(task, next)} />
                                <div className="min-w-0">
                                    <p className={cn("truncate text-title font-bold", isDone && "text-muted-foreground line-through decoration-border")}>{task.title}</p>
                                    {task.description && <p className="truncate text-meta font-medium text-muted-foreground">{task.description}</p>}
                                </div>
                                <span className={cn("text-right text-body font-semibold whitespace-nowrap", isDone ? "text-muted-foreground" : overdue ? "text-wr-late" : "")}>
                                    {isDone
                                        ? task.completed_date ? `Done ${date(task.completed_date)}` : "Done"
                                        : task.due_date ? `${overdue ? "Overdue since" : "Due"} ${date(task.due_date)}` : "No due date"}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}
            {tasks.length > TASK_LIMIT ? (
                <FootLink href={`/projects/${projectId}?tab=tasks`} icon={<ListChecksIcon aria-hidden />}>See all {tasks.length} tasks</FootLink>
            ) : !completed ? (
                // Straight to the form, not just the tab
                <FootLink href={`/projects/${projectId}?tab=tasks&add=task`} icon={<PlusIcon aria-hidden />}>Add a task</FootLink>
            ) : null}
        </section>
    );
}

function TimePanel({ project, entries, invoices, date, barInSchedule }: {
    project: Project;
    entries: TimeEntry[];
    invoices: Invoice[];
    date: (iso: string) => string;
    /** The Schedule already shows Hours used, so the figures stand without a second bar. */
    barInSchedule: boolean;
}) {
    const logged = entries.reduce((sum, entry) => sum + Number(entry.hours), 0);
    const estimate = Number(project.estimated_hours ?? 0);
    const codeById = new Map(invoices.map((invoice) => [invoice.id, invoice.code]));
    const recent = [...entries].sort((a, b) => b.entry_date.localeCompare(a.entry_date)).slice(0, ENTRY_LIMIT);
    const pct = estimate > 0 ? Math.min(100, (logged / estimate) * 100) : 0;

    return (
        <section aria-labelledby="time-title" className={panelClass}>
            <SectionTitle id="time-title">Time</SectionTitle>
            {entries.length === 0 ? (
                // "0 h logged" over an empty bar and a link to edit nothing say less than one plain line
                <p className="mt-1 mb-4 text-body font-medium text-muted-foreground">
                    No time logged{estimate > 0 ? `, against an estimate of ${hours(estimate)}` : ""}.{" "}
                    <Link href={`/projects/${project.id}?tab=time`} className="font-semibold text-primary underline-offset-4 hover:underline">Log time</Link>
                </p>
            ) : (
            <>
            <div className="my-3.5 grid gap-2">
                <p className="flex justify-between gap-4 text-body font-semibold tabular-nums">
                    {hours(logged)} logged
                    <span className="font-medium text-muted-foreground">{estimate > 0 ? `of ${hours(estimate)} estimated` : "No estimate"}</span>
                </p>
                {estimate > 0 && !barInSchedule && (
                    <div className="h-2 overflow-hidden rounded-full bg-border" role="progressbar" aria-label="Hours logged against the estimate" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                        <div className={cn("h-full rounded-full", logged > estimate ? "bg-wr-late" : "bg-primary")} style={{ width: `${pct}%` }} />
                    </div>
                )}
            </div>
            {recent.length > 0 && (
                <ul>
                    {recent.map((entry) => (
                        <li key={entry.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-baseline gap-3 border-t py-3 text-body font-semibold">
                            <time dateTime={entry.entry_date} className="font-medium text-muted-foreground">{date(entry.entry_date)}</time>
                            <MetaLine className="min-w-0">
                                <span className="truncate">{entry.description || "Time entry"}</span>
                                {entry.invoice_id && codeById.has(entry.invoice_id)
                                    ? <span className="hidden shrink-0 font-medium whitespace-nowrap text-muted-foreground @md:inline">On {invoiceRef(codeById.get(entry.invoice_id))}</span>
                                    : entry.billable === false && project.billing_type === "hourly" ? <span className="shrink-0 font-medium whitespace-nowrap text-muted-foreground">Not billable</span> : null}
                            </MetaLine>
                            <span className="tabular-nums">{hours(Number(entry.hours))}</span>
                        </li>
                    ))}
                </ul>
            )}
            <FootLink href={`/projects/${project.id}?tab=time`} icon={<ClockIcon aria-hidden />}>
                {entries.length > ENTRY_LIMIT ? `See all ${entries.length} entries` : "Edit entries"}
            </FootLink>
            </>
            )}
        </section>
    );
}

function MoneyAndClient({ quietAction, project, client, invoices, timeEntries, expenses, milestones, currency, locale }: {
    /** The schedule already carries the next invoice, so this one steps back to a link. */
    quietAction: boolean;
    project: Project;
    client: Client | null;
    invoices: Invoice[];
    timeEntries: TimeEntry[];
    expenses: Expense[];
    milestones: Milestone[];
    currency: string;
    locale: string;
}) {
    // The Schedule's strip already carries the next invoice: here the actions step back to links
    const actionClass = quietAction ? "h-11 justify-start px-0 font-semibold" : "h-11 w-full rounded-control bg-card";
    const [billingFee, setBillingFee] = useState(false);
    const fee = Number(project.value ?? 0);
    const budget = Number(project.budget ?? 0);
    const writtenOff = Number(project.written_off ?? 0);
    const isHourly = project.billing_type === "hourly";
    // Measured against the fee, so tax and rebilled expenses (which aren't part of it) are left out
    const passThrough = rebilledByInvoice(expenses);
    const billed = sumByCurrency(invoices.filter(isBilled), (invoice) => invoiceFeeNet(invoice, passThrough), (invoice) => currencyOf(invoice, currency));
    const taxed = invoices.some((invoice) => isBilled(invoice) && Number(invoice.tax_amount) > 0);
    const spent = timeEntries.filter((entry) => !isHourly || entry.billable !== false).reduce((sum, entry) => sum + Number(entry.hours) * Number(entry.rate), 0);
    // Time waits to be invoiced only on hourly work; a fixed fee already covers it
    const unbilled = isHourly ? unbilledAmount(timeEntries) : 0;
    const tally = feeTally(project, invoices, passThrough);
    const leftToInvoice = !isHourly && fee > 0 ? tally.left : null;
    // Money already in an unsent draft isn't offered again; the draft is the next step
    const inDraft = leftToInvoice ? Math.min(tally.drafted, leftToInvoice) : 0;
    const draft = inDraft > 0 && tally.undrafted === 0 ? invoices.find((invoice) => invoice.status === "draft" && currencyOf(invoice, currency) === currency && invoiceFeeNet(invoice, passThrough) > 0) : undefined;
    const m = (amount: number) => money(amount, currency, locale);
    // The fee is tallied in its own currency; an invoice in another one is shown but never counted against it
    const otherCurrencies = Object.keys(billed).filter((code) => code !== currency);
    const leftNote = [
        inDraft > 0 ? `${m(inDraft)} of it in a draft` : null,
        otherCurrencies.length > 0 ? `${otherCurrencies.join(" and ")} invoices not counted` : null,
    ].filter(Boolean).join(". ") || undefined;
    // Costs: the expenses the freelancer carries, and on a fixed fee the time at the internal rate;
    // rebillable expenses pass through to the client, so they're shown apart and never count as cost
    const spending = expenseTally(expenses, currency);
    const { costs, margin } = feeMargin(fee, spent, spending.own);
    const showMargin = !isHourly && fee > 0 && costs > 0;
    // "Invoice unbilled work" pulls in hourly time and rebillable expenses together
    const unbilledWork = [unbilled > 0 && "time=unbilled", spending.toRebill > 0 && "expenses=unbilled"].filter(Boolean).join("&");
    const unbilledLabel = unbilled > 0 && spending.toRebill > 0
        ? `Invoice ${m(unbilled + spending.toRebill)} of time and expenses`
        : unbilled > 0 ? `Invoice ${m(unbilled)} of time` : `Invoice ${m(spending.toRebill)} of expenses`;

    return (
        <aside aria-labelledby="money-title" className="min-w-0 px-2 @4xl/page:pt-1">
            <SectionTitle id="money-title">Money</SectionTitle>
            <dl className="mt-1.5 text-body font-medium">
                <FactRow label={isHourly ? "Hourly rate" : "Fee"} value={isHourly ? `${m(Number(project.hourly_rate ?? 0))}/h` : fee > 0 ? m(fee) : "Not set"} first />
                <FactRow
                    label={taxed ? "Invoiced before tax" : "Invoiced"}
                    value={otherCurrencies.length > 0
                        // Several currencies never share a line: one per line, the project's own first
                        ? <MoneyStack lines={moneyEntries(billed, currency).map(([code, amount]) => ({ code, text: money(amount, code, locale) }))} restClassName="text-title" />
                        : m(billed[currency] ?? 0)}
                />
                {writtenOff > 0 && <FactRow label="Written off" value={m(writtenOff)} note={project.written_off_reason || undefined} />}
                {leftToInvoice !== null && <FactRow label="Left to invoice" value={m(leftToInvoice)} accent={leftToInvoice > 0} note={leftNote} />}
                {unbilled > 0 && <FactRow label="Time not invoiced" value={m(unbilled)} accent={leftToInvoice === null} />}
                {spending.total > 0 && (
                    <FactRow
                        label="Your expenses"
                        value={m(spending.own)}
                        note={spending.toRebill > 0
                            ? `Not counting ${m(spending.toRebill)} to rebill`
                            : spending.rebilled > 0 ? `Not counting ${m(spending.rebilled)} rebilled` : undefined}
                    />
                )}
                {showMargin && (
                    <FactRow
                        label="Left after costs"
                        value={m(margin)}
                        late={margin < 0}
                        note={spent > 0 && spending.own > 0 ? `${m(spent)} of time, ${m(spending.own)} of expenses` : spent > 0 ? "Your time at its rate" : "Your expenses"}
                    />
                )}
                {/* Nothing logged yet: "£0 of £2,800" says nothing */}
                {budget > 0 && spent > 0 && (
                    <FactRow label="Budget used" note="Your time at its rate" value={<>{m(spent)} <span className="text-meta font-medium text-muted-foreground">of {m(budget)}</span></>} late={spent > budget} />
                )}
            </dl>
            <div className={cn("mt-3 grid", quietAction ? "gap-0" : "gap-2")}>
                {(() => {
                    const completedProject = project.status === "completed";
                    const action = draft
                        ? { href: `/invoices/${draft.id}`, label: `Open draft ${invoiceRef(draft.code)}` }
                        : !isHourly && fee > 0 && tally.undrafted > 0
                            ? completedProject
                                ? { href: `/invoices/new?project=${project.id}&final=1`, label: "Create the final invoice" }
                                : { onClick: () => setBillingFee(true), label: "Invoice part of the fee" }
                            : { href: `/invoices/new?project=${project.id}${unbilledWork ? `&${unbilledWork}` : ""}`, label: unbilledWork ? unbilledLabel : "Create invoice" };
                    const content = <><FileUpIcon aria-hidden />{action.label}</>;
                    return "href" in action ? (
                        <Button asChild variant={quietAction ? "link" : "outline"} className={actionClass}><Link href={action.href!}>{content}</Link></Button>
                    ) : (
                        <Button variant={quietAction ? "link" : "outline"} className={actionClass} onClick={action.onClick}>{content}</Button>
                    );
                })()}
                {/* Beside the fee's own next step, expenses to rebill still get their way onto an invoice */}
                {spending.toRebill > 0 && (draft || (!isHourly && fee > 0 && tally.undrafted > 0)) && (
                    <Button asChild variant={quietAction ? "link" : "outline"} className={actionClass}>
                        <Link href={`/invoices/new?project=${project.id}&expenses=unbilled`}>
                            <FileUpIcon aria-hidden />Invoice {m(spending.toRebill)} of expenses
                        </Link>
                    </Button>
                )}
            </div>
            <DialogExit value={billingFee}>
                {(_, open) => <InvoiceFeeDialog project={project} milestones={milestones} invoices={invoices} left={tally.undrafted} drafted={inDraft} locale={locale} open={open} onOpenChange={setBillingFee} />}
            </DialogExit>

            <SectionTitle className="mt-8">Client</SectionTitle>
            {client ? (
                <div className="mt-2.5">
                    <Link href={`/clients/${client.id}`} className="text-title font-bold underline-offset-4 hover:underline">{clientName(client)}</Link>
                    <MetaLine className="text-meta font-medium text-muted-foreground">
                        {client.company && <span className="truncate">{client.name}</span>}
                        {client.last_contact && <span className="shrink-0 whitespace-nowrap">Last contact {shortDate(client.last_contact.slice(0, 10), locale, todayISO())}</span>}
                    </MetaLine>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {client.email && (
                            <Button asChild variant="outline" className="h-11 rounded-control">
                                <a href={`mailto:${client.email}`}><MailIcon aria-hidden />Email</a>
                            </Button>
                        )}
                        {client.phone && (
                            <Button asChild variant="outline" className="h-11 rounded-control">
                                <a href={`tel:${client.phone}`}><PhoneIcon aria-hidden />Call</a>
                            </Button>
                        )}
                        <Button asChild variant="outline" className="hidden h-11 rounded-control @xl/page:inline-flex">
                            <Link href={`/clients/${client.id}`}>Client page</Link>
                        </Button>
                    </div>
                </div>
            ) : (
                <p className="mt-2 text-body font-medium text-muted-foreground">No client linked.</p>
            )}

            {(project.category || (project.tags?.length ?? 0) > 0) && (
                <>
                    <SectionTitle className="mt-8">Category &amp; tags</SectionTitle>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {project.category && <span className="rounded-chip bg-card px-2.5 py-1 text-meta font-semibold">{project.category}</span>}
                        {project.tags?.map((tag) => <span key={tag.id} className="rounded-chip border px-2.5 py-1 text-meta font-medium">{tag.name}</span>)}
                    </div>
                </>
            )}
        </aside>
    );
}

function FootLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
    return (
        <Link
            href={href}
            className="-mx-1 mt-1 flex min-h-12 items-center gap-2.5 border-t px-1 text-body font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_svg]:size-4"
        >
            {icon}
            {children}
        </Link>
    );
}
