import { AppRail, PhoneBar } from "@/components/app-rail";
import { DemoBanner } from "@/components/demo-banner";
import { QueryProvider } from "@/components/query-provider";
import { Sidebar, SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { manrope } from "@/lib/fonts";
import { Suspense } from "react";
import { DEMO_BANNER_SCRIPT } from "@/lib/demo-banner";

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
                className="workroom bg-background"
                style={{ "--sidebar-width": RAIL_WIDTH } as React.CSSProperties}
            >
                {/* First stop for keyboard users: past the banner and the rail, straight to the page */}
                <a
                    href="#content"
                    className="sr-only rounded-control bg-primary px-4 py-3 text-body font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                    Skip to content
                </a>
                <Sidebar className="py-4 pl-4 group-data-[side=left]:border-r-0 *:data-[slot=sidebar-inner]:rounded-panel dark:*:data-[slot=sidebar-inner]:ring-1 dark:*:data-[slot=sidebar-inner]:ring-sidebar-border print:hidden">
                    <Suspense fallback={null}>
                        <AppRail fontClassName={manrope.className} />
                    </Suspense>
                </Sidebar>

                <SidebarInset>
                    <header className="sticky top-0 z-20 border-b bg-background md:hidden print:hidden">
                        <PhoneBar fontClassName={manrope.className} />
                    </header>

                    {/* `page` is the container every signed-in page sizes against, so layouts follow the space left by the rail */}
                    <div className="@container/page flex-1 min-w-0 p-4 sm:p-6 max-w-[1600px] w-full mx-auto print:p-0">
                        {/* Decides before paint whether the demo notice shows, so the page never jumps down */}
                        <script dangerouslySetInnerHTML={{ __html: DEMO_BANNER_SCRIPT }} />
                        <div className="print:hidden">
                            <DemoBanner />
                        </div>
                        <div id="content" tabIndex={-1} className="outline-none">
                            {children}
                        </div>
                    </div>
                </SidebarInset>
            </SidebarProvider>
        </QueryProvider>
    );
}
