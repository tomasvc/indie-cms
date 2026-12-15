import { manrope } from "@/lib/fonts";

/** Opens the Workroom scope (tokens in globals.css) and the container the dashboard layout queries. */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return <div className={`${manrope.variable} workroom @container/dash`}>{children}</div>;
}
