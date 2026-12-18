"use client";

import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/workroom";
import { profileQuery, userQuery } from "@/lib/queries/account";
import { SettingsForm } from "./settings-form";

export function SettingsPageContent({ fallback }: { fallback: React.ReactNode }) {
    const { data: profile } = useQuery(profileQuery);
    const { data: user } = useQuery(userQuery);

    if (profile === undefined || user === undefined) return fallback;

    return (
        <div className="flex max-w-4xl flex-col gap-6 animate-fadein">
            <PageHeader title="Settings" />
            <SettingsForm profile={profile} isDemo={Boolean(user?.is_anonymous)} />
        </div>
    );
}
