"use client";

import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/workroom";
import { getClientTotals, sortClients } from "@/lib/helpers/clients";
import { clientsQuery } from "@/lib/queries/clients";
import { invoicesQuery } from "@/lib/queries/invoices";
import { profileQuery } from "@/lib/queries/account";
import { ClientsView } from "./clients-view";
import { CreateClientDialog } from "./create-client-dialog";
import { ClientsPageFallback } from "./clients-fallback";

export function ClientsPageContent() {
    const { data: clients } = useQuery(clientsQuery);
    const { data: invoices } = useQuery(invoicesQuery);
    const { data: profile } = useQuery(profileQuery);

    if (!clients || !invoices || profile === undefined) return <ClientsPageFallback />;

    return (
        <div className="flex flex-col gap-5 animate-fadein @4xl/page:gap-6">
            <PageHeader
                title="Clients"
                actions={<CreateClientDialog />}
            />
            <ClientsView
                clients={sortClients(clients)}
                totals={getClientTotals(invoices)}
                currency={profile?.currency || "USD"}
                locale={profile?.language || "en"}
            />
        </div>
    );
}
