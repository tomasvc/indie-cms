import type { Metadata } from "next";
import { QueryProvider } from "@/components/query-provider";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = {
    title: "Set up your invoices",
    description: "Your name, business, currency and rate: the details every invoice carries.",
};

/**
 * Outside the signed-in layout on purpose: until onboarding is done the proxy sends every app page
 * back here, so the rail's links would only bounce. It continues the sign-up screens instead.
 */
export default function OnboardingPage() {
    return (
        <QueryProvider>
            <OnboardingFlow />
        </QueryProvider>
    );
}
