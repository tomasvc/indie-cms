"use client";

import { useQuery } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import { clientName, headerActionClass, PageHeader } from "@/components/workroom";
import { Button } from "@/components/ui/button";
import { projectsQuery } from "@/lib/queries/projects";
import { clientsQuery } from "@/lib/queries/clients";
import { profileQuery } from "@/lib/queries/account";
import { ProjectsView } from "./projects-view";
import { ProjectsPageFallback } from "./projects-fallback";
import { CreateProjectDialog } from "./create-project-dialog";

export function ProjectsPageContent() {
    const { data: projects } = useQuery(projectsQuery);
    const { data: clientNames } = useQuery({
        ...clientsQuery,
        select: (clients) => Object.fromEntries(clients.map((client) => [client.id, clientName(client)])),
    });
    const { data: profile } = useQuery(profileQuery);

    if (!projects || !clientNames || profile === undefined) return <ProjectsPageFallback />;

    return (
        <div className="flex min-w-0 flex-col gap-5 animate-fadein @4xl/page:gap-6">
            <PageHeader
                title="Projects"
                actions={
                    <CreateProjectDialog
                        trigger={
                            <Button className={headerActionClass}>
                                <PlusIcon aria-hidden />
                                New project
                            </Button>
                        }
                    />
                }
            />
            <ProjectsView projects={projects} clientNames={clientNames} locale={profile?.language || "en"} />
        </div>
    );
}
