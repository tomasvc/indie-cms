import type { Metadata } from "next";
import { DashboardContent } from "@/app/(authenticated)/dashboard/(components)/dashboard-content";
import { DashboardFixtureToggle } from "@/components/dev/dashboard-fixture-toggle";

export default function DashboardPage() {
  return (
    <>
      <DashboardContent />
      {/* Dev only: flips the dashboard between real data and the stress fixtures */}
      {process.env.NODE_ENV === "development" && <DashboardFixtureToggle />}
    </>
  );
}

export const metadata: Metadata = {
  title: "Dashboard",
}
