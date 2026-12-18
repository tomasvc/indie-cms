import { Suspense } from "react";
import type { Metadata } from "next";
import { InvoicesPageContent } from "./(components)/invoices-page-content";
import { InvoicesPageFallback } from "./(components)/invoices-fallback";

export default function Invoices() {
    // The open invoice lives in the URL (?invoice=), which is read on the client
    return (
        <Suspense fallback={<InvoicesPageFallback />}>
            <InvoicesPageContent />
        </Suspense>
    );
}

export const metadata: Metadata = {
    title: "Invoices",
    description: "Who owes you what, and what has been paid.",
};
