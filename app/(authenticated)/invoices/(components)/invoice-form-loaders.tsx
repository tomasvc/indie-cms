"use client";

import { use } from "react";
import { notFound } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { NotFoundState } from "@/components/not-found-state";
import { InvoiceFormFallback } from "./invoice-form-fallback";
import { amountReceived, feeTally, invoiceTaxDefaults, paymentTermsDays, invoiceRef } from "@/lib/helpers/invoices";
import { feeInvoiceLine, milestoneInvoice, type FeePart } from "@/lib/helpers/milestones";
import { projectMilestonesQuery } from "@/lib/queries/milestones";
import { isUnbilled, timeEntriesToLineItems } from "@/lib/helpers/time-entries";
import { expensesToLineItems, rebilledByInvoice, unbilledExpenses } from "@/lib/helpers/expenses";
import { projectExpensesQuery } from "@/lib/queries/expenses";
import { addDaysISO, todayISO } from "@/lib/money";
import { clientsQuery } from "@/lib/queries/clients";
import { projectsQuery } from "@/lib/queries/projects";
import { invoiceQuery, invoicesQuery, nextInvoiceCode } from "@/lib/queries/invoices";
import { projectTimeEntriesQuery } from "@/lib/queries/time-entries";
import { profileQuery } from "@/lib/queries/account";
import { InvoiceFormPage, type NewInvoiceDefaults } from "./invoice-form-page";

type NewInvoiceSearchParams = Promise<{
    project?: string;
    client?: string;
    time?: string;
    /** expenses=unbilled bills the project's rebillable expenses, at cost. */
    expenses?: string;
    /** Part of a fixed fee: a milestone, a percentage, an amount, or what's left (final=1). */
    milestone?: string;
    percent?: string;
    amount?: string;
    final?: string;
}>;

const positive = (value: string | undefined) => {
    const n = Number(value);
    return value && Number.isFinite(n) && n > 0 ? n : null;
};

export function NewInvoicePage({ searchParams }: { searchParams: NewInvoiceSearchParams }) {
    const params = use(searchParams);
    const { project: projectParam, client: clientParam, time: timeParam, expenses: expensesParam } = params;
    const { data: projects } = useQuery(projectsQuery);
    const { data: clients } = useQuery(clientsQuery);
    const { data: invoices } = useQuery(invoicesQuery);
    const { data: profile } = useQuery(profileQuery);
    // Arriving from a project or client page pre-selects it (and the project's client and currency)
    const project = projects?.find((p) => p.id === projectParam);
    // ?time=unbilled turns the project's unbilled time into the invoice's lines
    const billTime = !!project && timeParam === "unbilled";
    const { data: unbilledTime } = useQuery({
        ...projectTimeEntriesQuery(project?.id ?? ""),
        select: (entries) => entries.filter(isUnbilled),
        enabled: billTime,
    });
    // ?expenses=unbilled adds the rebillable expenses no invoice carries yet, in the project's currency.
    // The project's expenses are read either way: what earlier invoices rebilled isn't fee
    const billExpenses = !!project && expensesParam === "unbilled";
    const { data: projectExpenses } = useQuery({ ...projectExpensesQuery(project?.id ?? ""), enabled: !!project });

    // ?milestone=, ?percent=, ?amount= or ?final=1 bill part of the project's fixed fee
    const billsMilestone = !!project && !!params.milestone;
    const { data: milestone } = useQuery({
        ...projectMilestonesQuery(project?.id ?? ""),
        select: (milestones) => milestones.find((m) => m.id === params.milestone) ?? null,
        enabled: billsMilestone,
    });

    if (!projects || !clients || !invoices || profile === undefined || (billTime && !unbilledTime) || (!!project && !projectExpenses) || (billsMilestone && milestone === undefined)) {
        return <InvoiceFormFallback />;
    }

    // A milestone is billed once: send the visitor to the invoice that bills it instead of a form that would fail
    const billedOn = milestone ? milestoneInvoice(milestone.id, invoices) : null;
    if (milestone && billedOn) {
        return (
            <NotFoundState
                eyebrow="Already billed"
                title={<>“{milestone.title}” is on <span className="whitespace-nowrap">{invoiceRef(billedOn.code)}</span></>}
                reason="Each milestone is billed once. Open that invoice, or void it if the milestone needs billing again."
                href={`/invoices/${billedOn.id}`}
                linkLabel={`Go to ${invoiceRef(billedOn.code)}`}
            />
        );
    }

    const timeEntries = billTime ? unbilledTime ?? [] : [];
    const expenses = billExpenses ? unbilledExpenses(projectExpenses ?? [], project?.currency || "USD") : [];
    const locale = profile?.language || "en";
    const clientId = project?.client_id ?? clients.find((c) => c.id === clientParam)?.id;
    // The client's own terms, currency and tax treatment come first; Settings fill the gaps
    const client = clients.find((c) => c.id === clientId) ?? null;
    const issueDate = todayISO();
    const nextCode = nextInvoiceCode(invoices);

    let feeLine: NewInvoiceDefaults["feeLine"];
    if (project && !billTime && !billExpenses) {
        const currency = project.currency || "USD";
        // Drafts count as spoken for, so "the rest" never bills a draft's money twice
        const { fee, undrafted: left } = feeTally(project, invoices.filter((invoice) => invoice.project_id === project.id), rebilledByInvoice(projectExpenses ?? []));
        const amount = positive(params.amount);
        const percent = positive(params.percent);
        const part: FeePart | null = milestone
            ? { kind: "milestone", title: milestone.title, amount: amount ?? Number(milestone.amount) }
            : params.final === "1"
              ? { kind: "final" }
              : percent && percent <= 100
                ? { kind: "percent", percent }
                : amount
                  ? { kind: "amount", amount }
                  : null;
        const line = part ? feeInvoiceLine(part, { fee, left, currency, locale: profile?.language || "en" }) : null;
        if (line) feeLine = { ...line, milestoneId: milestone?.id };
    }
    const hourlyRate = Number(profile?.hourly_rate);
    const projectRate = Number(project?.hourly_rate);

    return (
        <InvoiceFormPage
            projects={projects}
            clients={clients}
            from={profile}
            defaults={{
                code: nextCode,
                currency: project?.currency || client?.currency || profile?.currency || "USD",
                issueDate,
                dueDate: addDaysISO(issueDate, paymentTermsDays(client, profile)),
                tax: invoiceTaxDefaults(client, profile),
                projectId: project?.id,
                clientId,
                hourlyRate: projectRate > 0 ? projectRate : Number.isFinite(hourlyRate) && hourlyRate > 0 ? hourlyRate : 0,
                timeLineItems: timeEntriesToLineItems(timeEntries, profile?.language || undefined),
                timeEntryIds: timeEntries.map((entry) => entry.id),
                expenseLineItems: expensesToLineItems(expenses, locale),
                expenseIds: expenses.map((expense) => expense.id),
                feeLine,
            }}
        />
    );
}

export function EditInvoicePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const { data: invoice } = useQuery(invoiceQuery(id));
    const { data: projects } = useQuery(projectsQuery);
    const { data: clients } = useQuery(clientsQuery);
    const { data: profile } = useQuery(profileQuery);

    if (invoice === undefined || !projects || !clients || profile === undefined) return <InvoiceFormFallback />;
    if (!invoice) notFound();

    // Money received makes the invoice a record of what the client paid against
    if (invoice.status === "paid" || amountReceived(invoice) > 0) {
        return (
            <NotFoundState
                eyebrow={invoice.status === "paid" ? "Paid" : "Part paid"}
                title={<><span className="whitespace-nowrap">{invoiceRef(invoice.code)}</span> has a payment</>}
                reason="Money has been received against it, so it stays as the client paid it. To change it, remove its payments first."
                href={`/invoices/${invoice.id}`}
                linkLabel="Back to the invoice"
            />
        );
    }
    if (invoice.status === "void") {
        return (
            <NotFoundState
                eyebrow="Void"
                title={<><span className="whitespace-nowrap">{invoiceRef(invoice.code)}</span> is void</>}
                reason="A voided invoice stays on record as it was. Create a new invoice instead."
                href={`/invoices/${invoice.id}`}
                linkLabel="Back to the invoice"
            />
        );
    }

    return <InvoiceFormPage projects={projects} clients={clients} invoice={invoice} from={profile} />;
}
