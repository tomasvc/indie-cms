"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Folder, Home, Menu, Receipt, Users } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { NavUser } from "@/components/nav-user";
import { cn } from "@/lib/utils";

const mainNav = [
    { label: "Dashboard", href: "/dashboard", icon: Home },
    { label: "Projects", href: "/projects", icon: Folder },
    { label: "Clients", href: "/clients", icon: Users },
    { label: "Invoices", href: "/invoices", icon: Receipt },
    // { label: "Time & Earnings", href: "/earnings", icon: Clock },
    // { label: "Portfolio", href: "/portfolio", icon: BriefcaseBusiness },
];

// A section stays highlighted on its detail pages too (e.g. /invoices/123)
const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";

function LogoTile() {
    return (
        <span className="grid size-10 place-items-center rounded-[12px] bg-wr-mist text-[15px] font-extrabold text-[#112e28]" aria-hidden>
            OS
        </span>
    );
}

/**
 * The Workroom navigation rail: dark, narrow and always labelled (no icon-only state).
 * On desktop it is a fixed column with stacked icon-over-label items; on phones the same
 * component fills the sheet opened from the phone bar, with full-width rows.
 */
export function AppRail({ fontClassName }: { fontClassName: string }) {
    const { isMobile, setOpenMobile } = useSidebar();
    const pathname = usePathname();

    if (isMobile) {
        const close = () => setOpenMobile(false);
        return (
            <div className={cn(fontClassName, "flex h-full flex-col gap-6 px-4 pt-5 pb-6")}>
                <Link href="/dashboard" onClick={close} className={cn("flex items-center gap-3 self-start rounded-[12px] pr-2", focusRing)}>
                    <LogoTile />
                    <span className="text-[17px] font-bold tracking-[-0.01em] text-sidebar-accent-foreground">Freelance OS</span>
                </Link>
                <nav aria-label="Primary">
                    <ul className="flex flex-col gap-1">
                        {mainNav.map((item) => {
                            const active = isActive(pathname, item.href);
                            return (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        onClick={close}
                                        aria-current={active ? "page" : undefined}
                                        className={cn(
                                            "flex h-12 items-center gap-3 rounded-[14px] px-3.5 text-[15px] font-semibold transition-colors [&_svg]:size-5",
                                            focusRing,
                                            active
                                                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                                : "hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                                        )}
                                    >
                                        <item.icon aria-hidden />
                                        {item.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </div>
        );
    }

    return (
        <div className={cn(fontClassName, "flex h-full flex-col items-center px-2.5 pt-6 pb-5")}>
            <Link href="/dashboard" className={cn("mb-[18px] rounded-[12px]", focusRing)}>
                <LogoTile />
                <span className="sr-only">Freelance OS dashboard</span>
            </Link>
            <nav aria-label="Primary" className="w-full">
                <ul className="flex flex-col items-center gap-2">
                    {mainNav.map((item) => {
                        const active = isActive(pathname, item.href);
                        return (
                            <li key={item.href}>
                                <Link
                                    href={item.href}
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                        "flex w-[74px] flex-col items-center gap-2 rounded-[14px] px-1 pt-3.5 pb-2.5 text-[12px] leading-none font-semibold transition-colors [&_svg]:size-5",
                                        focusRing,
                                        active
                                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                                            : "hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                                    )}
                                >
                                    <item.icon aria-hidden />
                                    <span>{item.label}</span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
            <div className="mt-auto flex flex-col items-center gap-2">
                <ThemeSwitcher
                    side="right"
                    align="end"
                    className="size-11 rounded-full text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground [&_svg]:size-[18px]"
                />
                <NavUser side="right" />
            </div>
        </div>
    );
}

/** The phone top bar: menu (opens the rail as a sheet), name, theme and account. Hidden from 768px. */
export function PhoneBar({ fontClassName }: { fontClassName: string }) {
    const { toggleSidebar, openMobile } = useSidebar();
    return (
        <div className={cn(fontClassName, "flex h-14 items-center gap-1 px-2")}>
            <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Open navigation"
                aria-expanded={openMobile}
                className="grid size-11 place-items-center rounded-[12px] outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[22px]"
            >
                <Menu aria-hidden />
            </button>
            <Link href="/dashboard" className="rounded-md px-1 text-[17px] font-bold tracking-[-0.01em] outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Freelance OS
            </Link>
            <div className="ml-auto flex items-center">
                <ThemeSwitcher side="bottom" align="end" className="size-11 rounded-full [&_svg]:size-[18px]" />
                <NavUser side="bottom" />
            </div>
        </div>
    );
}
