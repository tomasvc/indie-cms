"use client";

import { use } from "react";
import { notFound, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { InvoiceDocument } from "@/components/invoice-document";
import { Skeleton } from "@/components/ui/skeleton";
import { todayISO } from "@/lib/money";
import { invoiceQuery } from "@/lib/queries/invoices";
import { clientsQuery } from "@/lib/queries/clients";
import { projectsQuery } from "@/lib/queries/projects";
import { profileQuery, userQuery } from "@/lib/queries/account";
import { InvoiceActionBar } from "./invoice-action-bar";
import { InvoicePayments } from "./invoice-payments";
import { invoiceState } from "./invoice-state";
import { InvoiceDocumentSkeleton } from "./invoices-fallback";

/** One invoice on its own, ready to print or save as a PDF. */
export function InvoicePageContent({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const { data: invoice } = useQuery(invoiceQuery(id));
    const { data: clients } = useQuery(clientsQuery);
    const { data: projects } = useQuery(projectsQuery);
    const { data: profile } = useQuery(profileQuery);
    const { data: user } = useQuery(userQuery);
    // ?chase=1 arrives from a reminder that's due on the dashboard: the reminder opens straight away
    const chase = useSearchParams().get("chase") === "1";

    if (invoice === undefined || !clients || !projects || profile === undefined || user === undefined) return <InvoiceDocumentFallback />;
    if (!invoice) notFound();

    const client = clients.find((c) => c.id === invoice.client_id) ?? null;
    const project = projects.find((p) => p.id === invoice.project_id);
    const locale = profile?.language || "en";
    const state = invoiceState(invoice, locale, todayISO());

    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3.5 animate-fadein">
            <InvoiceActionBar invoice={invoice} state={state} locale={locale} place="page" openChase={chase} />
            <InvoicePayments invoice={invoice} locale={locale} />
            <InvoiceDocument heading="h1"
                locale={locale}
                stamp={state.stamp}
                invoice={{
                    ...invoice,
                    items: [...invoice.items].sort((a, b) => a.position - b.position),
                    from: { ...profile, email: user?.email },
                    to: client,
                    project: project?.title,
                }}
            />
        </div>
    );
}

export function InvoiceDocumentFallback() {
    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3.5" aria-busy="true">
            <div className="flex flex-wrap justify-between gap-2">
                <Skeleton className="h-11 w-32 rounded-control" />
                <div className="flex gap-2">
                    {[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-28 rounded-control" />)}
                </div>
            </div>
            <InvoiceDocumentSkeleton />
        </div>
    );
}
