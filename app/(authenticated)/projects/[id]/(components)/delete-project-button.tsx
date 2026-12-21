"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArchiveIcon, CircleCheckIcon, EllipsisIcon, PencilIcon, TrashIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { headerActionClass } from "@/components/workroom";
import { cn } from "@/lib/utils";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import type { ActionState as ProjectActionState } from "@/lib/forms/action-state";
import { useServerAction } from "@/hooks/use-server-action";

type ProjectAction = (state: ProjectActionState, formData: FormData) => Promise<ProjectActionState>;

export function DeleteProjectButton({
    id,
    title,
    canDelete,
    isArchived,
    deleteProject,
    archiveProject,
    complete,
    editHref,
}: {
    id: string;
    title: string;
    canDelete: boolean;
    isArchived: boolean;
    deleteProject: ProjectAction;
    archiveProject: ProjectAction;
    /** The closing checklist: completing the project, or going back over one already completed. */
    complete?: { label: string; onSelect: () => void };
    /** On phones, Edit folds into this menu so the header stays one row. */
    editHref?: string;
}) {
    const [open, setOpen] = useState(false);
    const [runDelete] = useServerAction(deleteProject);
    const [runArchive] = useServerAction(archiveProject);
    const [deleteState, deleteAction, isDeleting] = useActionState(runDelete, {});
    const [archiveState, archiveAction, isArchiving] = useActionState(runArchive, {});

    if (!canDelete && isArchived && !complete && !editHref) return null;

    const mode = canDelete ? "delete" : "archive";
    const error = archiveState.error ?? deleteState.error;
    const isPending = isDeleting || isArchiving;
    const Icon = mode === "delete" ? TrashIcon : ArchiveIcon;
    const label = mode === "delete" ? "Delete" : "Archive";

    return (
        <>
        {/* Consequential, so it sits in a labelled menu rather than as a bare icon beside the primary action */}
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className={cn(headerActionClass, "min-w-11 px-3")} aria-label="More actions">
                    <EllipsisIcon aria-hidden />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {editHref && (
                    // The menu portals outside the page container, so @xl/page never matches in it: 38rem of viewport
                    // is where the page reaches 36rem (16px padding a side) and the header's own Edit appears
                    <DropdownMenuItem asChild className="min-[38rem]:hidden">
                        <Link href={editHref}>
                            <PencilIcon aria-hidden />
                            Edit project
                        </Link>
                    </DropdownMenuItem>
                )}
                {complete && (
                    <DropdownMenuItem onSelect={complete.onSelect}>
                        <CircleCheckIcon aria-hidden />
                        {complete.label}
                    </DropdownMenuItem>
                )}
                {!(isArchived && !canDelete) && (
                    <>
                        {(complete || editHref) && <DropdownMenuSeparator className={cn(!complete && "min-[38rem]:hidden")} />}
                        <DropdownMenuItem variant={mode === "delete" ? "destructive" : "default"} onSelect={() => setOpen(true)}>
                            <Icon aria-hidden />
                            {label} project
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        {mode === "delete" ? `Delete ${title}?` : `Archive ${title}?`}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                        {mode === "delete"
                            ? "It's removed for good."
                            : "This project has invoices, time or expenses on it, so it can't be deleted. Archiving keeps its history and moves it to the Archived column."}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                {error && <p className="text-body text-destructive">{error}</p>}
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isPending}>Keep it</AlertDialogCancel>
                    {mode === "delete" && deleteState.error && (
                        <form action={archiveAction}>
                            <input type="hidden" name="id" value={id} />
                            <Button type="submit" variant="secondary" disabled={isPending}>
                                {isArchiving ? "Archiving…" : "Archive instead"}
                            </Button>
                        </form>
                    )}
                    <form action={mode === "delete" ? deleteAction : archiveAction}>
                        <input type="hidden" name="id" value={id} />
                        <Button
                            type="submit"
                            variant={mode === "delete" ? "destructive" : "default"}
                            disabled={isPending || (mode === "delete" && Boolean(deleteState.error))}
                        >
                            {mode === "delete"
                                ? isDeleting ? "Deleting…" : "Delete project"
                                : isArchiving ? "Archiving…" : "Archive project"}
                        </Button>
                    </form>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    );
}
