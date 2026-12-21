"use client";

import Link from "next/link";
import { ClientStatusBadge } from "@/components/client-status-badge";
import { MetaLine, moneyTotals, panelClass, shortDate } from "@/components/workroom";
import { totalsFor, type ClientTotals } from "@/lib/helpers/clients";
import { todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Client } from "@/types";
import { EmptyState } from "@/components/empty-state";
import { CreateClientDialog } from "./create-client-dialog";

interface ClientsListProps {
    clients: Client[];
    totals: Record<string, ClientTotals>;
    currency: string;
    locale: string;
}

/** One panel of client rows; the whole row is the link. No avatar: the name is the identifier, and only projects carry a mark. */
export function ClientsList({ clients, totals, currency, locale }: ClientsListProps) {
    if (clients.length === 0) {
        return (
            <div className={cn(panelClass, "py-2 @2xl/page:py-2")}>
                <EmptyState art="clients" title="No clients yet" action={<CreateClientDialog />}>
                    Add the people you work with, then link projects and invoices to them.
                </EmptyState>
            </div>
        );
    }

    const today = todayISO();
    return (
        <section aria-label="Clients" className={cn(panelClass, "py-2 @2xl/page:py-2")}>
            {/* Column heads once, on wide panels; narrow rows label their own figures */}
            <div aria-hidden className="hidden grid-cols-[minmax(0,1fr)_7.5rem_8.5rem_8.5rem] gap-x-3.5 border-b pt-2.5 pb-2 text-meta font-medium text-muted-foreground @2xl:grid">
                <span>Client</span>
                <span>Last contact</span>
                <span className="text-right">Billed</span>
                <span className="text-right">Owed</span>
            </div>
            <ul className="stagger grid">
                {clients.map((client) => {
                    const { billed, owed } = totalsFor(totals, client.id);
                    const hasOwed = Object.values(owed).some((amount) => amount > 0);
                    const name = client.company || client.name;
                    return (
                        <li key={client.id} className="border-t first:border-t-0">
                            <Link
                                href={`/clients/${client.id}`}
                                className="group -mx-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2 rounded-row px-2 py-3.5 transition-colors duration-150 hover:bg-muted/60 active:bg-muted/60 active:duration-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none @2xl:grid-cols-[minmax(0,1fr)_7.5rem_8.5rem_8.5rem]"
                            >
                                <span className="col-span-2 min-w-0 @2xl:col-span-1">
                                    <span className="flex items-center gap-2">
                                        <span className="truncate text-title font-bold group-hover:underline group-hover:underline-offset-4">{name}</span>
                                        {/* Active is the default, so only Lead and Archived are named */}
                                        {client.status !== "active" && <ClientStatusBadge status={client.status} className="shrink-0 text-meta" />}
                                    </span>
                                    <MetaLine className="text-meta font-medium text-muted-foreground">
                                        <span className="truncate">{client.company ? client.name : client.email || "No company"}</span>
                                        {client.last_contact && (
                                            <span className="shrink-0 whitespace-nowrap @2xl:hidden">Last contact {shortDate(client.last_contact, locale, today)}</span>
                                        )}
                                    </MetaLine>
                                </span>
                                <span className="hidden text-body font-medium whitespace-nowrap text-muted-foreground @2xl:block">
                                    <span className="sr-only">Last contact </span>
                                    {client.last_contact ? shortDate(client.last_contact, locale, today) : <><span aria-hidden>—</span><span className="sr-only">not recorded</span></>}
                                </span>
                                <Figure label="Billed" value={moneyTotals(billed, locale, currency, 2)} title={moneyTotals(billed, locale, currency, Infinity)} className="col-start-1 @2xl:col-start-auto" />
                                <Figure label="Owed" value={moneyTotals(owed, locale, currency, 2)} title={moneyTotals(owed, locale, currency, Infinity)} strong={hasOwed} className="col-start-2 row-start-2 text-right @2xl:col-start-auto @2xl:row-start-auto" />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

function Figure({ label, value, title, strong, className }: { label: string; value: string; title?: string; strong?: boolean; className?: string }) {
    return (
        <span className={cn("@2xl:text-right", className)}>
            <span className="block text-meta font-medium text-muted-foreground @2xl:sr-only">{label}</span>
            <span title={title !== value ? title : undefined} className={cn("block text-title whitespace-nowrap tabular-nums", strong ? "font-bold" : "font-semibold text-muted-foreground")}>{value}</span>
        </span>
    );
}
