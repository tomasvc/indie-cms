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
import { TimeEntryForm } from "../../projects/[id]/(components)/time-entry-form";

type LoggableProject = { id: string; title: string; currency: string | null; hourly_rate: number | null };

/** Log time from the dashboard without opening the project first. */
export function LogTimeButton({ projects, profileRate, defaultProjectId, className }: {
    projects: LoggableProject[];
    className?: string;
    profileRate: number;
    /** Falls back to the first project when missing or no longer active. */
    defaultProjectId?: string | null;
}) {
    const [open, setOpen] = useState(false);
    const [projectId, setProjectId] = useState(
        projects.find((p) => p.id === defaultProjectId)?.id ?? projects[0]?.id ?? ""
    );
    const project = projects.find((p) => p.id === projectId);
    const rate = Number(project?.hourly_rate) > 0 ? Number(project?.hourly_rate) : profileRate;
    const { data: tasks = [] } = useQuery({ ...projectTasksQuery(projectId), enabled: open && !!projectId });

    if (projects.length === 0) return null;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className={className}>
                    <ClockIcon className="hidden @xl/dash:block" aria-hidden />
                    Log time
                </Button>
            </DialogTrigger>
            <DialogContent>
                {project && (
                    <TimeEntryForm
                        key={project.id}
                        projectId={project.id}
                        tasks={tasks}
                        currency={project.currency || "USD"}
                        defaultHourlyRate={rate}
                        onDone={() => setOpen(false)}
                        onSaved={(formData) => {
                            // The entry lands on the project page, not here, so say where it went
                            const hours = Number(formData.get("hours"));
                            const billable = ["on", "true"].includes(String(formData.get("billable")));
                            toast(`Logged ${hours === 1 ? "1 hour" : `${hours} hours`} to ${project.title}`, {
                                description: billable ? "Listed under Needs attention until it's invoiced." : "Marked as non-billable.",
                            });
                        }}
                        leadingFields={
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
                        }
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
