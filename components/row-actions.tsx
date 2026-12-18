"use client";

import { EllipsisIcon, PencilIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type Extra = { label: string; icon: React.ReactNode; onSelect: () => void };

/**
 * Edit and delete on a list row. On a narrow card they fold into one 44px menu, so delete is never a
 * stray tap beside edit; from @xl they sit on the row as icon buttons. `name` says which row the
 * actions are for ("Edit 3 h on Dec 12"). Without `onDelete` the row can't be deleted (it's billed).
 */
export function RowActions({ name, onEdit, onDelete, extra, desktopClassName }: {
    name: string;
    onEdit: () => void;
    onDelete?: () => void;
    /** One more action that comes before edit, e.g. opening a receipt. */
    extra?: Extra;
    /** Extra classes on the inline buttons, e.g. revealing them on hover. */
    desktopClassName?: string;
}) {
    return (
        <>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="-mr-2 size-11 rounded-control text-muted-foreground @xl:hidden" aria-label={`More for ${name}`}>
                        <EllipsisIcon aria-hidden />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {extra && <DropdownMenuItem onSelect={extra.onSelect}>{extra.icon}{extra.label}</DropdownMenuItem>}
                    <DropdownMenuItem onSelect={onEdit}><PencilIcon aria-hidden />Edit</DropdownMenuItem>
                    {onDelete && (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={onDelete}><TrashIcon aria-hidden />Delete</DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
            <div className={cn("hidden gap-1 @xl:flex @xl:justify-end", desktopClassName)}>
                {extra && (
                    <Button variant="ghost" size="icon" className="size-9 rounded-control" onClick={extra.onSelect} aria-label={`${extra.label} for ${name}`} title={extra.label}>
                        {extra.icon}
                    </Button>
                )}
                <Button variant="ghost" size="icon" className="size-9 rounded-control" onClick={onEdit} aria-label={`Edit ${name}`}>
                    <PencilIcon className="size-4" />
                </Button>
                {onDelete && (
                    <Button variant="ghost" size="icon" className="size-9 rounded-control text-muted-foreground hover:text-wr-late" onClick={onDelete} aria-label={`Delete ${name}`}>
                        <TrashIcon className="size-4" />
                    </Button>
                )}
            </div>
        </>
    );
}
