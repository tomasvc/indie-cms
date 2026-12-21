"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/workroom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Folder, Home, Menu, Receipt, Settings, Users } from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { NavUser } from "@/components/nav-user";
import { RailCreate } from "@/components/rail-create";
import { cn } from "@/lib/utils";

const mainNav = [
    { label: "Dashboard", href: "/dashboard", icon: Home },
    { label: "Projects", href: "/projects", icon: Folder },
    { label: "Clients", href: "/clients", icon: Users },
    { label: "Invoices", href: "/invoices", icon: Receipt },
];
// Settings sits apart at the foot of the rail, but it is a destination like the rest, so the pill reaches it too
const settingsNav = { label: "Settings", href: "/settings", icon: Settings };
const allNav = [...mainNav, settingsNav];

// A section stays highlighted on its detail pages too (e.g. /invoices/123)
const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring";

/** A rail item: a 20px icon over a 12px label, 74px wide. Pressing it sinks it a little. */
const railItemClass = cn(
    "flex w-[74px] flex-col items-center gap-2 rounded-row px-1 pt-3.5 pb-2.5 text-caption leading-none font-semibold transition-[color,background-color,scale] duration-200 active:scale-[0.94] active:duration-75 motion-reduce:active:scale-100 [&_svg]:size-5",
    focusRing
);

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
                <Link href="/dashboard" onClick={close} className={cn("flex items-center gap-3 self-start rounded-control pr-2", focusRing)}>
                    <LogoMark />
                    <span className="text-lead font-bold tracking-[-0.01em] text-sidebar-accent-foreground">Workroom</span>
                </Link>
                <nav aria-label="Primary">
                    <ul className="flex flex-col gap-1">
                        {allNav.map((item) => {
                            const active = isActive(pathname, item.href);
                            return (
                                <li key={item.href}>
                                    <Link
                                        href={item.href}
                                        onClick={close}
                                        aria-current={active ? "page" : undefined}
                                        className={cn(
                                            "flex h-12 items-center gap-3 rounded-row px-3.5 text-title font-semibold transition-colors [&_svg]:size-5",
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
            <nav aria-label="Primary" className="flex min-h-0 w-full flex-1 flex-col items-center">
                <Link href="/dashboard" className={cn("mb-[18px] rounded-control", focusRing)}>
                    <LogoMark />
                    <span className="sr-only">Workroom dashboard</span>
                </Link>
                <RailNav pathname={pathname} />
            </nav>
            <div className="mt-2 flex flex-col items-center gap-2">
                <NavUser side="right" />
            </div>
        </div>
    );
}

/**
 * The rail's destinations. One Rail Moss pill slides to the current page, and it moves as soon as
 * a destination is pressed, so the rail answers within a frame even while the page is loading.
 * Below the four sections sits the New menu, an action rather than a place, so the pill never lands
 * on it; Settings waits at the foot.
 */
function RailNav({ pathname }: { pathname: string }) {
    const listRef = useRef<HTMLUListElement>(null);
    const [target, setTarget] = useState<string | null>(null);
    const [pill, setPill] = useState<{ y: number; h: number } | null>(null);
    const [animate, setAnimate] = useState(false);

    // The route has caught up with the press (or never will: a cancelled navigation lets go after a while)
    useEffect(() => setTarget(null), [pathname]);
    useEffect(() => {
        if (!target) return;
        const timer = window.setTimeout(() => setTarget(null), 6000);
        return () => window.clearTimeout(timer);
    }, [target]);

    const current = target ?? allNav.find((item) => isActive(pathname, item.href))?.href ?? null;

    useLayoutEffect(() => {
        const list = listRef.current;
        const measure = () => {
            const item = current ? list?.querySelector<HTMLElement>(`[data-href="${current}"]`) : null;
            setPill(item ? { y: item.offsetTop, h: item.offsetHeight } : null);
        };
        measure();
        // Settings follows the window's height, so the pill has to follow it there
        if (!list) return;
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        return () => observer.disconnect();
    }, [current]);

    useEffect(() => {
        if (!pill || animate) return;
        const frame = requestAnimationFrame(() => setAnimate(true));
        return () => cancelAnimationFrame(frame);
    }, [pill, animate]);

    const link = (item: (typeof allNav)[number], className?: string) => {
        const active = isActive(pathname, item.href);
        const shown = current === item.href;
        return (
            <li key={item.href} data-href={item.href} className={cn("relative", className)}>
                <Link
                    href={item.href}
                    onClick={(event) => {
                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                        if (!isActive(pathname, item.href) || pathname !== item.href) setTarget(item.href);
                    }}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                        railItemClass,
                        shown
                            ? cn("text-sidebar-accent-foreground", !pill && "bg-sidebar-accent")
                            : "hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                    )}
                >
                    <item.icon aria-hidden />
                    <span>{item.label}</span>
                </Link>
            </li>
        );
    };

    return (
        <ul ref={listRef} className="relative flex w-full flex-1 flex-col items-center gap-2">
            {pill && (
                <span
                    aria-hidden
                    className={cn(
                        "pointer-events-none absolute top-0 left-1/2 w-[74px] rounded-row bg-sidebar-accent",
                        animate && "transition-[translate,height] duration-300 ease-arrive motion-reduce:transition-none"
                    )}
                    style={{ translate: `-50% ${pill.y}px`, height: pill.h }}
                />
            )}
            {mainNav.map((item) => link(item))}
            <li className="relative mt-1 flex flex-col items-center">
                <span aria-hidden className="mb-3 block h-px w-10 bg-wr-seam" />
                <RailCreate className={cn(railItemClass, "hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent/50 data-[state=open]:text-sidebar-accent-foreground")} />
            </li>
            {link(settingsNav, "mt-auto")}
        </ul>
    );
}

/** The phone top bar: menu (opens the rail as a sheet), name and account. Hidden from 768px. */
export function PhoneBar({ fontClassName }: { fontClassName: string }) {
    const { toggleSidebar, openMobile } = useSidebar();
    return (
        <div className={cn(fontClassName, "flex h-14 items-center gap-1 px-2")}>
            <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Open navigation"
                aria-expanded={openMobile}
                className="grid size-11 place-items-center rounded-control outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[22px]"
            >
                <Menu aria-hidden />
            </button>
            <Link href="/dashboard" className="flex min-h-11 items-center rounded-md px-1 text-lead font-bold tracking-[-0.01em] outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Workroom
            </Link>
            <div className="ml-auto flex items-center">
                <NavUser side="bottom" />
            </div>
        </div>
    );
}
