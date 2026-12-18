import { NotFoundState } from "@/components/not-found-state";

export default function NotFound() {
    return (
        <NotFoundState
            title="There's nothing at this address"
            reason="The link may be old, or the page was moved. Everything you work with is a click away in the sidebar."
            href="/dashboard"
            linkLabel="Dashboard"
        />
    );
}
