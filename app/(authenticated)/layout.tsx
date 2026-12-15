import { AppRail, PhoneBar } from "@/components/app-rail";
import { DemoBanner } from "@/components/demo-banner";
import { QueryProvider } from "@/components/query-provider";
import { Sidebar, SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { manrope } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import { Suspense } from "react";

// The rail is 94px wide and floats 16px in from the window edge
const RAIL_WIDTH = "6.875rem";

export default function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <QueryProvider>
            {/* `open` pins the desktop rail: it is already the compact form, and collapsing it further would leave icon-only navigation */}
            <SidebarProvider
                open
                className={cn(manrope.variable, "bg-background")}
                style={{ "--sidebar-width": RAIL_WIDTH } as React.CSSProperties}
            >
                <Sidebar className="py-4 pl-4 group-data-[side=left]:border-r-0 *:data-[slot=sidebar-inner]:rounded-[22px] dark:*:data-[slot=sidebar-inner]:ring-1 dark:*:data-[slot=sidebar-inner]:ring-sidebar-border print:hidden">
                    <Suspense fallback={null}>
                        <AppRail fontClassName={manrope.className} />
                    </Suspense>
                </Sidebar>

                <SidebarInset>
                    <header className="sticky top-0 z-20 border-b bg-background md:hidden print:hidden">
                        <PhoneBar fontClassName={manrope.className} />
                    </header>

                    <div className="flex-1 min-w-0 p-4 sm:p-6 max-w-[1600px] w-full mx-auto print:p-0">
                        <div className="print:hidden">
                            <DemoBanner />
                        </div>
                        {children}
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </QueryProvider>
    );
}
