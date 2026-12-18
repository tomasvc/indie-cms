'use client';

import { Client } from "@/types";
import type { ClientTotals } from "@/lib/helpers/clients";
import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClientsList } from "./clients-list";
import { ClientsTable } from "./clients-table";
import { getStoredClientsView, type ClientsViewType } from "./clients-fallback";

const CLIENTS_VIEW_KEY = "clients-view";

interface ClientsViewProps {
    clients: Client[];
    totals: Record<string, ClientTotals>;
    currency: string;
    locale: string;
}

export function ClientsView({ clients, totals, currency, locale }: ClientsViewProps) {
    const [state, setState] = useState<"list" | "table">("list");

    useEffect(() => {
        const stored = getStoredClientsView();
        setState(stored);
    }, []);

    const handleTabChange = (value: string) => {
        const v = value as ClientsViewType;
        setState(v);
        if (typeof window !== "undefined") {
            window.localStorage.setItem(CLIENTS_VIEW_KEY, v);
        }
    };

    return (
        <Tabs value={state} onValueChange={handleTabChange} className="flex flex-col gap-4">
            {/* Phones get the list only: the table needs more width than a phone has */}
            <TabsList className="hidden @xl/page:inline-flex">
                <TabsTrigger value="list">List</TabsTrigger>
                <TabsTrigger value="table">Table</TabsTrigger>
            </TabsList>
            <TabsContent value="list">
                <ClientsList clients={clients} totals={totals} currency={currency} locale={locale} />
            </TabsContent>
            {state === "table" && (
                <div className="@xl/page:hidden">
                    <ClientsList clients={clients} totals={totals} currency={currency} locale={locale} />
                </div>
            )}
            <TabsContent value="table" className="hidden @xl/page:block">
                <ClientsTable clients={clients} totals={totals} currency={currency} locale={locale} />
            </TabsContent>
        </Tabs>
    )
}