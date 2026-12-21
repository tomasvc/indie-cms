"use client"

import {
    LogOut,
    Settings,
} from "lucide-react"

import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { profileQuery, userQuery } from "@/lib/queries/account";
import { cn } from "@/lib/utils";

type User = { full_name: string; email: string; avatar_url?: string | null };

/** "Claire Bannister" → "AR"; one name gives one letter. */
function initials(name: string) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    const first = parts[0].charAt(0);
    const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
    return (first + last).toUpperCase();
}

/**
 * The account menu, opened from the avatar. Sits at the foot of the navigation rail
 * (menu opens to the right) and at the end of the phone bar (menu opens below).
 * It also holds the theme, as a labelled choice rather than an icon in the rail.
 */
export function NavUser({ side = "right", className }: { side?: "right" | "bottom"; className?: string }) {
    const { data: authUser } = useQuery(userQuery);
    const { data: profile } = useQuery(profileQuery);
    // Hold the avatar's space while the account loads
    if (!authUser || profile === undefined) return <span className={cn("block size-11 shrink-0", className)} aria-hidden />;

    const demo = Boolean(authUser.is_anonymous);
    const metadataName = typeof authUser.user_metadata?.full_name === "string" ? authUser.user_metadata.full_name : "";
    const fullName = profile?.full_name || metadataName;

    return (
        <NavUserMenu
            user={{ email: authUser.email ?? "", full_name: fullName || (demo ? "Claire Bannister" : ""), avatar_url: profile?.avatar_url ?? null }}
            demo={demo}
            side={side}
            className={className}
        />
    );
}

function UserAvatar({ user, className }: { user: User; className?: string }) {
    return (
        <Avatar className={cn("size-9 after:hidden", className)}>
            {user.avatar_url && <AvatarImage src={user.avatar_url} alt="" />}
            <AvatarFallback className="bg-wr-mist text-caption font-bold text-wr-on-lime [font-family:inherit]">
                {initials(user.full_name || user.email)}
            </AvatarFallback>
        </Avatar>
    );
}

function NavUserMenu({ user, demo, side, className }: {
    user: User;
    demo: boolean;
    side: "right" | "bottom";
    className?: string;
}) {
    const router = useRouter();
    const name = user.full_name || user.email;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Account menu for ${name}`}
                    className={cn(
                        "grid size-11 shrink-0 place-items-center rounded-full outline-none transition-[box-shadow] focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:ring-2 data-[state=open]:ring-ring/60",
                        className
                    )}
                >
                    <UserAvatar user={user} />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="min-w-56 rounded-lg" side={side} align="end" sideOffset={side === "right" ? 12 : 6}>
                <DropdownMenuLabel className="p-0 font-normal">
                    <div className="flex items-center gap-2 px-1 py-1.5 text-left text-body">
                        <UserAvatar user={user} className="size-8" />
                        <div className="grid flex-1 text-left text-body leading-tight">
                            <span className="truncate font-medium text-foreground">{user.full_name}</span>
                            {!demo &&
                                <span className="truncate text-meta text-muted-foreground">{user.email}</span>
                            }
                        </div>
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                    <DropdownMenuItem onClick={() => router.push("/settings")}>
                        <Settings />
                        Settings
                    </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/auth/logout")}>
                    <LogOut />
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
