import { NotFoundState } from "@/components/not-found-state";

export default function ClientNotFound() {
    return (
        <NotFoundState
            title="This client isn't here"
            reason="They may have been deleted, or the link is from another account."
            href="/clients"
            linkLabel="Clients"
        />
    );
}
