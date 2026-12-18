"use client";

import { ClientStatusBadge } from "@/components/client-status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Client } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatLocalDate } from "@/lib/helpers/format";
import { totalsFor, type ClientTotals } from "@/lib/helpers/clients";
import { moneyTotals } from "@/components/workroom";
import { panelClass } from "@/components/workroom";
import { cn } from "@/lib/utils";

interface ClientsTableProps {
    clients: Client[];
    totals: Record<string, ClientTotals>;
    currency: string;
    locale: string;
}

export function ClientsTable({ clients, totals, currency, locale }: ClientsTableProps) {
    const router = useRouter();
    return (
        <div className={cn(panelClass, "overflow-hidden px-0 pt-1 pb-1 @2xl/page:px-0 @2xl/page:pt-1")}>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="pl-5">Company</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Billed</TableHead>
                        <TableHead>Owed</TableHead>
                        <TableHead className="pr-5">Last contact</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {clients.map((client) => (
                        <TableRow key={client.id} onClick={() => router.push(`/clients/${client.id}`)} className="cursor-pointer hover:bg-muted">
                            <TableCell className="pl-5 font-semibold">
                                <Link href={`/clients/${client.id}`} className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={(event) => event.stopPropagation()}>
                                    {client.company || client.name}
                                </Link>
                            </TableCell>
                            <TableCell>{client.company ? client.name : "—"}</TableCell>
                            <TableCell>{client.email || "—"}</TableCell>
                            <TableCell><ClientStatusBadge status={client.status} /></TableCell>
                            <TableCell className="tabular-nums" title={moneyTotals(totalsFor(totals, client.id).billed, locale, currency, Infinity)}>{moneyTotals(totalsFor(totals, client.id).billed, locale, currency, 2)}</TableCell>
                            <TableCell className="tabular-nums" title={moneyTotals(totalsFor(totals, client.id).owed, locale, currency, Infinity)}>{moneyTotals(totalsFor(totals, client.id).owed, locale, currency, 2)}</TableCell>
                            <TableCell className="pr-5">{formatLocalDate(client.last_contact, locale)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    )
}