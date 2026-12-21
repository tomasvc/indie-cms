"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ClockIcon, FilePlusIcon, FolderPlusIcon, PlusIcon, UserPlusIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LogTimeButton } from "@/components/log-time-button";
import { CreateProjectDialog } from "@/app/(authenticated)/projects/(components)/create-project-dialog";
import { CreateClientDialog } from "@/app/(authenticated)/clients/(components)/create-client-dialog";
import { profileQuery } from "@/lib/queries/account";
import { projectsQuery } from "@/lib/queries/projects";

type Dialog = "time" | "project" | "client" | null;

/**
 * The rail's New menu: start the common things from any page. It opens the same dialogs the
 * page headers use, and New invoice goes to the invoice form. Log time shows only while there is
 * an active project to log against, as on the dashboard.
 */
export function RailCreate({ className }: { className?: string }) {
    const router = useRouter();
    const [dialog, setDialog] = useState<Dialog>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const { data: profile } = useQuery(profileQuery);
    const { data: projects } = useQuery(projectsQuery);

    const loggable = (projects ?? [])
        .filter((project) => project.status === "active" || project.status === "review")
        .map((project) => ({ id: project.id, title: project.title, currency: project.currency, hourly_rate: project.hourly_rate, billing_type: project.billing_type }));
    const openChange = (which: Exclude<Dialog, null>) => (open: boolean) => {
        setDialog(open ? which : null);
        // The menu item that opened the dialog is gone, so hand focus back to New rather than the page
        if (!open) requestAnimationFrame(() => buttonRef.current?.focus());
    };

    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button ref={buttonRef} type="button" className={className}>
                        <PlusIcon aria-hidden />
                        <span>New</span>
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent side="right" align="start" sideOffset={12} className="min-w-48">
                    {loggable.length > 0 && (
                        <DropdownMenuItem onSelect={() => setDialog("time")}>
                            <ClockIcon aria-hidden />
                            Log time
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onSelect={() => router.push("/invoices/new")}>
                        <FilePlusIcon aria-hidden />
                        New invoice
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDialog("project")}>
                        <FolderPlusIcon aria-hidden />
                        New project
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setDialog("client")}>
                        <UserPlusIcon aria-hidden />
                        New client
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            {/* Mounted once the projects are in, so the dialog's project picker starts on a real project */}
            {profile && loggable.length > 0 && (
                <LogTimeButton
                    hideTrigger
                    projects={loggable}
                    rateDefaults={{ currency: profile.currency, hourly_rate: profile.hourly_rate }}
                    locale={profile.language || "en"}
                    open={dialog === "time"}
                    onOpenChange={openChange("time")}
                />
            )}
            <CreateProjectDialog open={dialog === "project"} onOpenChange={openChange("project")} />
            <CreateClientDialog hideTrigger open={dialog === "client"} onOpenChange={openChange("client")} />
        </>
    );
}
