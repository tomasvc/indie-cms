import { NotFoundState } from "@/components/not-found-state";

/** Seen by the sender's clients, who have no account: explain, and point them back to the sender. */
export default function SharedInvoiceNotFound() {
    return (
        <main className="workroom @container/page grid min-h-screen bg-background px-6 sm:px-12">
            <NotFoundState
                className="self-center"
                title="This invoice link no longer works"
                reason="The sender may have stopped sharing it, or replaced it with a new link. Ask them to send it again."
            />
        </main>
    );
}
