import { NotFoundState } from "@/components/not-found-state";

export default function ProjectNotFound() {
    return (
        <NotFoundState
            title="This project isn't here"
            reason="It may have been deleted, or the link is from another account. Archived projects stay on the Projects page."
            href="/projects"
            linkLabel="Projects"
        />
    );
}
