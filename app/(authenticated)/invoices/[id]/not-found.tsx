import { NotFoundState } from "@/components/not-found-state";

export default function InvoiceNotFound() {
    return (
        <NotFoundState
            title="This invoice isn't here"
            reason="It may have been deleted, or the link is from another account. Voided invoices stay on the Invoices page, under Void."
            href="/invoices"
            linkLabel="Invoices"
        />
    );
}
