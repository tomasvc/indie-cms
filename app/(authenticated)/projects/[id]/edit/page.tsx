import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getProject } from "@/lib/data/projects";
import { EditProjectPage } from "../(components)/edit-project-page";
import { ProjectFormFallback } from "../../(components)/form/project-form-fallback";
import { Metadata } from "next/dist/lib/metadata/types/metadata-interface";

export default function EditProject({ params }: { params: Promise<{ id: string }> }) {
    return (
        <Suspense fallback={<ProjectFormFallback />}>
            <EditProjectPage params={params} />
        </Suspense>
    );
}

export async function generateMetadata(
    { params }: { params: Promise<{ id: string }> },
): Promise<Metadata> {
    const project = await getProject((await params).id);
    if (!project) notFound();

    return {
        title: `Edit project - ${project.title}`,
        description: project.description,
    }
}
