import type { Metadata } from "next";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = {
    title: "Set up your invoices",
    description: "Your name, business, currency and rate: the details every invoice carries.",
};

export default function OnboardingPage() {
    return (
        <div className="flex w-full animate-fadein">
            <OnboardingFlow />
        </div>
    );
}
