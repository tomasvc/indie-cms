import type { Metadata } from "next";
import { SettingsPageContent } from "./(components)/settings-page-content";
import { SettingsFallback } from "./(components)/settings-fallback";

export default function SettingsPage() {
    return <SettingsPageContent fallback={<SettingsFallback />} />;
}

export const metadata: Metadata = {
    title: "Settings",
    description: "Your business details, defaults, region and password.",
};
