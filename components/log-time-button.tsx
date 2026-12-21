"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClockIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { projectTasksQuery } from "@/lib/queries/tasks";
import { toast } from "@/components/ui/toast";
import { billsTime, defaultTimeRate } from "@/lib/helpers/time-entries";
import { TimeEntryForm } from "@/app/(authenticated)/projects/[id]/(components)/time-entry-form";

type LoggableProject = { id: string; title: string; currency: string | null; hourly_rate?: number | null; billing_type?: string | null };

/** Log time from anywhere, without opening the project first. */
export function LogTimeButton({ projects, rateDefaults, defaultProjectId, className, variant = "outline", locale, open: openProp, onOpenChange, hideTrigger = false }: {
    projects: LoggableProject[];
    className?: string;
    /** Your default rate and its currency, used where a project has no rate of its own. */
    rateDefaults: { currency?: string | null; hourly_rate?: number | null };
    /** Falls back to the first project when missing or no longer active. */
    defaultProjectId?: string | null;
    /** Primary where logging time is the page's main action, as on a project. */
    variant?: "outline" | "default";
    locale?: string;
    /** Controlled, for opening the dialog from elsewhere too, such as a phone menu. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Leave the button out when something else opens the dialog, such as the rail's New menu. */
    hideTrigger?: boolean;
}) {
    const [openState, setOpenState] = useState(false);
    const open = openProp ?? openState;
    const setOpen = onOpenChange ?? setOpenState;
    const [projectId, setProjectId] = useState(
        projects.find((p) => p.id === defaultProjectId)?.id ?? projects[0]?.id ?? ""
    );
    const project = projects.find((p) => p.id === projectId);
    const rate = defaultTimeRate(project, rateDefaults);
    const hourly = billsTime(project);
    const { data: tasks = [] } = useQuery({ ...projectTasksQuery(projectId), enabled: open && !!projectId });

    if (projects.length === 0) return null;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {!hideTrigger && (
                <DialogTrigger asChild>
                    <Button variant={variant} className={className}>
                        <ClockIcon className="hidden @xl/page:block" aria-hidden />
                        Log time
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent>
                {project && (
                    <TimeEntryForm
                        key={project.id}
                        projectId={project.id}
                        tasks={tasks}
                        currency={project.currency || "USD"}
                        billingType={hourly ? "hourly" : "fixed"}
                        defaultHourlyRate={rate}
                        locale={locale}
                        onDone={() => setOpen(false)}
                        onSaved={(formData) => {
                            // The entry lands on the project page, not here, so say where it went
                            const hours = Number(formData.get("hours"));
                            const billable = ["on", "true"].includes(String(formData.get("billable")));
                            toast(`Logged ${hours === 1 ? "1 hour" : `${hours} hours`} to ${project.title}`, {
                                description: !hourly
                                    ? "Counted against the estimate. The fixed fee covers it."
                                    : billable ? "Listed under Needs attention until it's invoiced." : "Marked as non-billable.",
                            });
                        }}
                        // Logging from one project's page needs no project picker
                        leadingFields={projects.length > 1 && (
                            <Field>
                                <FieldLabel htmlFor="log-time-project">Project</FieldLabel>
                                <Select value={projectId} onValueChange={setProjectId}>
                                    <SelectTrigger id="log-time-project" className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {projects.map((p) => (
                                            <SelectItem key={p.id} value={p.id}>
                                                {p.title}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </Field>
                        )}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
