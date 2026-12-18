import { NotFoundState } from "@/components/not-found-state";

/** Addresses outside the app shell. Wears the Workroom scope so it looks like the rest of the product. */
export default function NotFound() {
    return (
        <main className="workroom @container/page grid min-h-screen bg-background px-6 sm:px-12">
            <NotFoundState
                className="self-center"
                title="There's nothing at this address"
                reason="The link may be old, or the page was moved."
                href="/dashboard"
                linkLabel="Go to Freelance OS"
            />
        </main>
    );
}
