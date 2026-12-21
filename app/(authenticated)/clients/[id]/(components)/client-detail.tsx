"use client";

import Link from "next/link";
import { use, useState } from "react";
import { notFound } from "next/navigation";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import { ArrowUpRightIcon, EllipsisIcon, FolderKanbanIcon, MessageSquarePlusIcon, PencilIcon, PlusIcon } from "lucide-react";
import { ClientStatusBadge } from "@/components/client-status-badge";
import { ProjectMark } from "@/components/project-mark";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FactRow, headerActionClass, IconTile, initials, money, moneyTotals, PageHeader, panelClass, projectDateLine, SectionTitle, MetaLine } from "@/components/workroom";
import { getClientTotals, totalsFor } from "@/lib/helpers/clients";
import { formatLocalDate } from "@/lib/helpers/format";
import { PROJECT_STATUS_LABEL } from "@/lib/helpers/projects";
import { todayISO } from "@/lib/money";
import { clientsQuery } from "@/lib/queries/clients";
import { projectsQuery } from "@/lib/queries/projects";
import { invoicesQuery } from "@/lib/queries/invoices";
import { profileQuery } from "@/lib/queries/account";
import { clientNotesQuery } from "@/lib/queries/notes";
import { LogNoteDialog, NotesLog } from "@/components/notes-log";
import { cn } from "@/lib/utils";
import type { Client, Invoice, Project } from "@/types";
import { InvoiceRow } from "../../../invoices/(components)/invoice-row";
import { ClientDetailFallback } from "./client-detail-fallback";
import { EditClientDialog } from "./edit-client-dialog";
import { CreateProjectDialog } from "../../../projects/(components)/create-project-dialog";
import { EmptyState } from "@/components/empty-state";

const PROJECT_STATUS_ORDER: Record<string, number> = { active: 0, review: 1, on_hold: 2, proposal: 3, draft: 4, completed: 5, archived: 6 };

export function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const { data: client, isFetching } = useQuery({ ...clientsQuery, select: (clients) => clients.find((c) => c.id === id) ?? null });
    const { data: projects } = useQuery(projectsQuery);
    const { data: invoices } = useQuery(invoicesQuery);
    const { data: profile } = useQuery(profileQuery);
    const { data: notes } = useQuery(clientNotesQuery(id));
    const isMutating = useIsMutating() > 0;
    const [editOpen, setEditOpen] = useState(false);
    const [noteOpen, setNoteOpen] = useState(false);
    const [projectOpen, setProjectOpen] = useState(false);

    // A client created moments ago isn't in the cached list until the refetch lands, and one being
    // deleted disappears before the redirect does
    if (!client && (isFetching || isMutating)) return <ClientDetailFallback />;
    if (!projects || !invoices || !notes || profile === undefined) return <ClientDetailFallback />;
    if (!client) notFound();

    const locale = profile?.language || "en";
    const currency = profile?.currency || "USD";
    const today = todayISO();
    const clientProjects = projects
        .filter((project) => project.client_id === client.id)
        .sort((a, b) => (PROJECT_STATUS_ORDER[a.status] ?? 9) - (PROJECT_STATUS_ORDER[b.status] ?? 9) || (a.due_date ?? "").localeCompare(b.due_date ?? ""));
    const clientInvoices = invoices.filter((invoice) => invoice.client_id === client.id);
    const projectTitle = new Map(clientProjects.map((project) => [project.id, project.title]));
    const name = client.company || client.name;

    return (
        <div className="flex flex-col gap-6 @4xl/page:gap-8">
            <PageHeader
                leading={<IconTile tone="muted" className="size-11 self-start rounded-control bg-card text-title font-extrabold @xl/page:size-14 @xl/page:rounded-card @xl/page:text-lead">{initials(name)}</IconTile>}
                title={name}
                description={
                    <MetaLine className="flex-wrap items-center gap-y-1">
                        <ClientStatusBadge status={client.status} />
                        <span>{client.company ? client.name : "Individual client"}</span>
                        {client.created_at && (
                            <span>Client since {formatLocalDate(client.created_at.slice(0, 10), locale, { month: "long", year: "numeric" })}</span>
                        )}
                    </MetaLine>
                }
                actions={
                    <>
                        <EditClientDialog
                            client={client}
                            open={editOpen}
                            onOpenChange={setEditOpen}
                            trigger={<Button variant="outline" className={cn(headerActionClass, "hidden @xl/page:inline-flex")}><PencilIcon aria-hidden />Edit</Button>}
                        />
                        <LogNoteDialog
                            subject={{ clientId: client.id }}
                            open={noteOpen}
                            onOpenChange={setNoteOpen}
                            trigger={<Button variant="outline" className={cn(headerActionClass, "hidden @xl/page:inline-flex")}><MessageSquarePlusIcon aria-hidden />Log contact</Button>}
                        />
                        <CreateProjectDialog
                            clientId={client.id}
                            open={projectOpen}
                            onOpenChange={setProjectOpen}
                            trigger={<Button variant="outline" className={cn(headerActionClass, "hidden @xl/page:inline-flex")}><FolderKanbanIcon aria-hidden />New project</Button>}
                        />
                        <Button asChild className={headerActionClass}>
                            <Link href={`/invoices/new?client=${client.id}`}><PlusIcon aria-hidden />New invoice</Link>
                        </Button>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className={cn(headerActionClass, "w-11 flex-none! px-0 @xl/page:hidden")} aria-label="More actions">
                                    <EllipsisIcon aria-hidden />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="min-w-44">
                                <DropdownMenuItem onSelect={() => setProjectOpen(true)}>
                                    <FolderKanbanIcon aria-hidden />
                                    New project
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setNoteOpen(true)}>
                                    <MessageSquarePlusIcon aria-hidden />
                                    Log contact
                                </DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                                    <PencilIcon aria-hidden />
                                    Edit client
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </>
                }
            />

            <div className="grid items-start gap-6 @4xl/page:grid-cols-[minmax(0,1fr)_19rem]">
                {/* One panel for the client's work: projects, then invoices, divided by a rule */}
                <div className="flex min-w-0 flex-col gap-6">
                    <div className={cn(panelClass, "min-w-0")}>
                        <ProjectsSection projects={clientProjects} currency={currency} locale={locale} today={today} />
                        <InvoicesSection invoices={clientInvoices} projectTitle={projectTitle} locale={locale} today={today} />
                    </div>
                    <NotesLog notes={notes} subject={{ clientId: client.id }} projects={projectTitle} locale={locale} action={false} />
                </div>
                {/* Beside the work on wide screens; above it on phones, so what's owed and how to reach them come first */}
                <ClientAside client={client} projects={clientProjects} invoices={clientInvoices} currency={currency} locale={locale} />
            </div>
        </div>
    );
}

function ProjectsSection({ projects, currency, locale, today }: { projects: Project[]; currency: string; locale: string; today: string }) {
    return (
        <section aria-labelledby="client-projects">
            <SectionTitle id="client-projects">Projects</SectionTitle>
            {projects.length === 0 ? (
                <EmptyState size="compact" art="projects" title="No projects yet">Start one with New project above.</EmptyState>
            ) : (
                <ul className="mt-2">
                    {projects.map((project) => {
                        const dateLine = projectDateLine(project, locale, today);
                        const fee = Number(project.value ?? 0);
                        return (
                            <li key={project.id} className="border-t first:border-t-0">
                                <Link
                                    href={`/projects/${project.id}`}
                                    className="group -mx-2 grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 rounded-row px-2 py-3.5 transition-colors duration-150 hover:bg-muted/60 active:bg-muted/60 active:duration-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <ProjectMark title={project.title} color={project.color} className="size-10 self-center rounded-control text-meta" />
                                    <span className="min-w-0">
                                        <span className="block truncate text-title font-bold underline-offset-4 group-hover:underline">{project.title}</span>
                                        <MetaLine className="text-meta font-medium text-muted-foreground">
                                            <span className="truncate">{PROJECT_STATUS_LABEL[project.status] ?? project.status}</span>
                                            <span className={cn("shrink-0 whitespace-nowrap", dateLine.late && "text-wr-late")}>{dateLine.text}</span>
                                        </MetaLine>
                                    </span>
                                    <span className="text-right text-title font-semibold whitespace-nowrap tabular-nums">
                                        {fee > 0 ? money(fee, project.currency || currency, locale) : "—"}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

function InvoicesSection({ invoices, projectTitle, locale, today }: { invoices: Invoice[]; projectTitle: Map<string, string>; locale: string; today: string }) {
    return (
        <section aria-labelledby="client-invoices" className="mt-3 border-t pt-5">
            <SectionTitle id="client-invoices">Invoices</SectionTitle>
            {invoices.length === 0 ? (
                <EmptyState size="compact" art="invoices" title="No invoices yet">Invoices for this client&apos;s projects will list here.</EmptyState>
            ) : (
                <ul className="mt-2">
                    {invoices.map((invoice) => (
                        <li key={invoice.id} className="border-t first:border-t-0">
                            <InvoiceRow invoice={invoice} context={projectTitle.get(invoice.project_id) ?? "Other project"} locale={locale} today={today} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function ClientAside({ client, projects, invoices, currency, locale }: { client: Client; projects: Project[]; invoices: Invoice[]; currency: string; locale: string }) {
    const totals = totalsFor(getClientTotals(invoices), client.id);
    const hasOwed = Object.values(totals.owed).some((amount) => amount > 0);
    const activeProjects = projects.filter((project) => project.status === "active" || project.status === "review").length;
    // Nothing owed reads as zero in the client's own currency: theirs if set, else what they're billed in
    const clientCurrency = client.currency || invoices[0]?.currency || projects[0]?.currency || currency;
    const sum = (value: typeof totals.owed) => moneyTotals(value, locale, clientCurrency) || money(0, clientCurrency, locale);
    const fields: Array<{ label: string; key: string; value: React.ReactNode | null }> = [
        { label: "Email", key: "email", value: client.email ? <a href={`mailto:${client.email}`} className="underline-offset-4 hover:underline">{client.email}</a> : null },
        { label: "Phone", key: "phone", value: client.phone ? <a href={`tel:${client.phone}`} className="underline-offset-4 hover:underline">{client.phone}</a> : null },
        {
            label: "Website",
            key: "website",
            value: client.website ? (
                <a href={client.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all underline-offset-4 hover:underline">
                    {client.website.replace(/^https?:\/\//, "")}
                    <ArrowUpRightIcon className="size-4 shrink-0 text-muted-foreground" aria-label="(opens in a new tab)" />
                </a>
            ) : null,
        },
        { label: "Address", key: "address", value: client.address ? <span className="whitespace-pre-line">{[client.address, client.country].filter(Boolean).join(", ")}</span> : null },
        { label: "VAT number", key: "VAT number", value: client.vat_number || null },
        {
            label: "Billing",
            key: "billing",
            value: client.currency || client.payment_terms_days != null || (client.tax_treatment && client.tax_treatment !== "standard")
                ? (
                      <MetaLine className="flex-wrap gap-y-1">
                          {[
                              client.currency,
                              client.payment_terms_days != null ? `${client.payment_terms_days} days to pay` : null,
                              client.tax_treatment === "reverse_charge" ? "Reverse charge" : client.tax_treatment === "exempt" ? "Tax exempt" : null,
                          ].filter(Boolean).map((part) => <span key={part}>{part}</span>)}
                      </MetaLine>
                  )
                : null,
        },
        // Kept by the log: notes, sent invoices, reminders and payments
        { label: "Last contact", key: "last contact", value: client.last_contact ? formatLocalDate(client.last_contact, locale) : null },
    ];
    const contact = fields.filter((field) => field.value !== null);
    // The details a client record is for; VAT and last contact are not asked for when missing
    const missing = fields.filter((field) => field.value === null && ["email", "phone", "website", "address"].includes(field.key)).map((field) => field.key);

    return (
        <aside aria-labelledby="client-money" className="min-w-0 px-2 @max-4xl/page:-order-1 @4xl/page:pt-1">
            <SectionTitle id="client-money">Money</SectionTitle>
            <dl className="mt-1.5 text-body font-medium">
                <FactRow label="Owed to you" value={sum(totals.owed)} accent={hasOwed} first />
                <FactRow label="Billed" value={sum(totals.billed)} />
                <FactRow label="Paid" value={sum(totals.paid)} />
                <FactRow label="Active projects" value={`${activeProjects} of ${projects.length}`} />
            </dl>

            <SectionTitle className="mt-8">Contact</SectionTitle>
            {/* Only what's known; anything missing is one link away rather than a list of "Not added" */}
            <dl className="mt-1.5 text-body font-medium">
                {contact.map((row, index) => (
                    <ContactRow key={row.label} label={row.label} first={index === 0}>{row.value}</ContactRow>
                ))}
            </dl>
            {missing.length > 0 && (
                <EditClientDialog
                    client={client}
                    trigger={
                        <button type="button" className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-control text-body font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                            <PlusIcon className="size-4" aria-hidden />
                            Add {missing.join(", ").replace(/, ([^,]*)$/, " or $1")}
                        </button>
                    }
                />
            )}
        </aside>
    );
}

function ContactRow({ label, first, children }: { label: string; first?: boolean; children: React.ReactNode }) {
    return (
        <div className={cn("py-3", !first && "border-t")}>
            <dt className="text-meta text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-title font-semibold text-foreground">{children}</dd>
        </div>
    );
}
