"use client";

import { DialogExit } from "@/components/dialog-exit";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { headerActionClass, PageHeader } from "@/components/workroom";
import { phoneHiddenClass, StickyActions } from "@/components/sticky-actions";
import { Input, inputShellClass, inputShellControlClass } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Client, Profile, Project } from "@/types";
import { createInvoice, updateInvoice } from "@/lib/actions/invoices";
import type { InvoiceWithLineItems } from "@/lib/queries/invoices";
import { useFlip } from "@/hooks/use-flip";
import { useServerAction } from "@/hooks/use-server-action";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import {
    INVOICE_CURRENCIES,
    LINE_ITEM_UNITS,
    calculateInvoiceTotals,
    invoiceCreateSchema,
    type InvoiceFormValues,
    type LineItemValues,
} from "@/lib/schemas/invoice";
import { PlusIcon, XIcon, CheckIcon } from "lucide-react";
import { formatMoney } from "@/lib/helpers/format";
import { addDaysISO, currencySymbol, todayISO } from "@/lib/money";
import { invoiceTaxDefaults, paymentTermsDays, type InvoiceTaxDefaults, invoiceRef } from "@/lib/helpers/invoices";
import { clientName, shortDate } from "@/components/workroom";
import { cn } from "@/lib/utils";
import { clientLabel, sortClients } from "@/lib/helpers/clients";

const FORM_ID = "invoice-form";

const newLineItem = (unitPrice = 0): LineItemValues => ({ description: "", quantity: 1, unit: "hrs", unitPrice });

const oneOf = <T extends string>(options: readonly T[], value: string | undefined, fallback: T): T =>
    options.includes(value as T) ? (value as T) : fallback;

function toFormValues(invoice: InvoiceWithLineItems): InvoiceFormValues {
    return {
        projectId: invoice.project_id,
        clientId: invoice.client_id,
        code: invoice.code,
        issueDate: invoice.issue_date?.slice(0, 10) ?? "",
        dueDate: invoice.due_date?.slice(0, 10) ?? "",
        currency: oneOf(INVOICE_CURRENCIES, invoice.currency, "USD"),
        notes: invoice.notes ?? "",
        discountValue: Number(invoice.discount_value ?? 0),
        discountType: invoice.discount_type ?? "flat",
        taxLabel: invoice.tax_label ?? "",
        taxRate: Number(invoice.tax_rate ?? 0),
        taxNote: invoice.tax_note ?? "",
        lineItems: invoice.items.length
            ? invoice.items.map((item) => ({
                description: item.description ?? "",
                quantity: Number(item.quantity),
                unit: oneOf(LINE_ITEM_UNITS, item.unit, "flat"),
                unitPrice: Number(item.unit_price),
            }))
            : [newLineItem()],
    };
}

const DEFAULT_VALUES: InvoiceFormValues = {
    projectId: "",
    clientId: "",
    code: "",
    issueDate: "",
    dueDate: "",
    currency: "USD",
    notes: "",
    discountValue: 0,
    discountType: "percent",
    taxLabel: "",
    taxRate: 0,
    taxNote: "",
    lineItems: [newLineItem()],
};

/** Starting values for a new invoice, worked out by the page (today's date, profile rate, ?project= …). */
export type NewInvoiceDefaults = {
    code?: string;
    currency?: string;
    issueDate?: string;
    dueDate?: string;
    projectId?: string;
    clientId?: string;
    hourlyRate?: number;
    /** The tax line for the client's treatment and the rate in Settings. */
    tax?: InvoiceTaxDefaults;
    /** Unbilled time to bill on this invoice: its lines, and the entries to mark as invoiced. */
    timeLineItems?: LineItemValues[];
    timeEntryIds?: string[];
    /** Rebillable expenses to bill at cost: their lines, and the expenses to mark as invoiced. */
    expenseLineItems?: LineItemValues[];
    expenseIds?: string[];
    /** Part of a fixed fee: its line, what it covers in words, and the milestone it bills (if one). */
    feeLine?: { lineItem: LineItemValues; summary: string; milestoneId?: string };
};

export function InvoiceFormPage({
    projects,
    clients,
    invoice,
    from,
    defaults = {},
}: {
    projects: Project[];
    clients: Client[];
    invoice?: InvoiceWithLineItems;
    /** The sender's details from Settings: shown where the invoice prints them, and the source of its defaults. */
    from: Pick<Profile, "full_name" | "company_name" | "address" | "tax_id" | "tax_label" | "tax_rate" | "reverse_charge_note" | "payment_terms_days" | "payment_details" | "language"> | null;
    defaults?: NewInvoiceDefaults;
}) {
    const isEdit = !!invoice;
    const defaultHourlyRate = defaults.hourlyRate ?? 0;
    const [isPending, startTransition] = useTransition();
    const [runCreateInvoice] = useServerAction(createInvoice);
    const [runUpdateInvoice] = useServerAction(updateInvoice);
    const router = useRouter();
    const form = useForm<InvoiceFormValues>({
        resolver: zodResolver(invoiceCreateSchema),
        defaultValues: invoice
            ? toFormValues(invoice)
            : {
                ...DEFAULT_VALUES,
                code: defaults.code ?? "",
                currency: oneOf(INVOICE_CURRENCIES, defaults.currency, "USD"),
                issueDate: defaults.issueDate ?? "",
                dueDate: defaults.dueDate ?? "",
                projectId: defaults.projectId ?? "",
                clientId: defaults.clientId ?? "",
                taxLabel: defaults.tax?.label ?? "",
                taxRate: defaults.tax?.rate ?? 0,
                taxNote: defaults.tax?.note ?? "",
                lineItems: defaults.timeLineItems?.length || defaults.expenseLineItems?.length
                    ? [...(defaults.timeLineItems ?? []), ...(defaults.expenseLineItems ?? [])]
                    : defaults.feeLine
                      ? [defaults.feeLine.lineItem]
                      : [newLineItem(defaultHourlyRate)],
                timeEntryIds: defaults.timeEntryIds ?? [],
                expenseIds: defaults.expenseIds ?? [],
                milestoneId: defaults.feeLine?.milestoneId,
            },
    });
    const [milestoneId, markedEntries, markedExpenses] = useWatch({ control: form.control, name: ["milestoneId", "timeEntryIds", "expenseIds"] });
    const billedEntryCount = isEdit ? 0 : defaults.timeEntryIds?.length ?? 0;
    const billedExpenseCount = isEdit ? 0 : defaults.expenseIds?.length ?? 0;
    const billedHours = (defaults.timeLineItems ?? []).reduce((sum, item) => sum + item.quantity, 0);
    const { register, control, formState: { errors, isDirty } } = form;
    const { fields, append, remove } = useFieldArray({ control, name: "lineItems" });
    const lineListRef = useFlip<HTMLDivElement>();

    const [currency, clientId, lineItems, discountValue, discountType, taxRate] = useWatch({
        control,
        name: ["currency", "clientId", "lineItems", "discountValue", "discountType", "taxRate"],
    });
    const client = clients.find((c) => c.id === clientId);
    const { lineTotals, subtotal, taxAmount, total } = calculateInvoiceTotals(lineItems, discountValue, discountType, taxRate);

    // A sent invoice is already with the client: saving it is a revision, confirmed first
    const isRevision = invoice?.status === "sent";
    const [pendingRevision, setPendingRevision] = useState<InvoiceFormValues | null>(null);

    /**
     * Choosing a client on a new invoice brings their terms, currency and tax treatment, unless
     * those fields were already changed by hand. A project's currency still wins over the client's.
     */
    function applyClientDefaults(nextClientId: string, projectCurrency?: string) {
        if (isEdit) return;
        const next = clients.find((c) => c.id === nextClientId);
        if (!next) return;
        const { dirtyFields } = form.formState;
        const options = { shouldDirty: true };
        const tax = invoiceTaxDefaults(next, from);
        if (!dirtyFields.taxRate && !dirtyFields.taxLabel && !dirtyFields.taxNote) {
            form.setValue("taxLabel", tax.label, options);
            form.setValue("taxRate", tax.rate, options);
            form.setValue("taxNote", tax.note, options);
        }
        const issueDate = form.getValues("issueDate");
        if (!dirtyFields.dueDate && issueDate) form.setValue("dueDate", addDaysISO(issueDate, paymentTermsDays(next, from)), options);
        const nextCurrency = projectCurrency ?? next.currency;
        if (!dirtyFields.currency && nextCurrency && INVOICE_CURRENCIES.includes(nextCurrency as never)) {
            form.setValue("currency", nextCurrency as InvoiceFormValues["currency"], options);
        }
    }

    function save(values: InvoiceFormValues, revise = false) {
        startTransition(async () => {
            const result = invoice ? await runUpdateInvoice(invoice.id, values, revise) : await runCreateInvoice(values);
            setPendingRevision(null);
            // Navigating after the mutation settles means the invoice page opens on the saved data
            if (invoice && result.ok) router.push(`/invoices/${invoice.id}`);
            applyServerErrors(form.setError, result);
        });
    }

    const onSubmit = form.handleSubmit((values) => (isRevision ? setPendingRevision(values) : save(values)));
    // Cancel and save: in the header on wide screens, pinned to the bottom of the screen on phones
    const actions = (
        <>
            <Button variant="outline" asChild className={headerActionClass}>
                <Link href={isEdit ? `/invoices/${invoice.id}` : "/invoices"}>Cancel</Link>
            </Button>
            <Button type="submit" form={FORM_ID} disabled={isPending} pending={isPending} className={headerActionClass}>
                {isEdit ? <CheckIcon aria-hidden /> : <PlusIcon aria-hidden />}
                {isEdit
                    ? isPending ? "Saving…" : "Save changes"
                    : isPending ? "Creating…" : "Create invoice"}
            </Button>
        </>
    );
    const sentOn = invoice?.sent_at ? shortDate(invoice.sent_at.slice(0, 10), from?.language || "en", todayISO()) : null;

    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
            <UnsavedChangesGuard when={isDirty && !isPending} message="This invoice has changes that haven't been saved." />
            <PageHeader
                title={isEdit ? `Edit ${invoiceRef(invoice.code)}` : "New invoice"}
                description={
                    isRevision ? (
                        <span className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline">Sent</Badge>
                            {clientName(client, "Your client")} already has this invoice{sentOn ? `, sent ${sentOn}` : ""}. Saving changes revises it.
                        </span>
                    ) : isEdit ? (
                        <span className="flex flex-wrap items-center gap-2">
                            <Badge variant="outline" className="capitalize">{invoice.status}</Badge>
                            Sending, payment and voiding are on the invoice itself.
                        </span>
                    ) : (
                        "Saved as a draft. Your client sees nothing until you send it."
                    )
                }
                actions={actions}
                actionsClassName={phoneHiddenClass}
            />

            {/* The form is the invoice: the same order, columns and type as the document the client opens */}
            <form
                id={FORM_ID}
                onSubmit={onSubmit}
                noValidate
                className="@container/doc grid gap-8 rounded-panel bg-card px-5 py-6 text-card-foreground @lg/page:px-10 @lg/page:py-9"
            >
                <header className="grid gap-3">
                    <h2 className="text-heading leading-tight font-bold tracking-[-0.02em]">Invoice</h2>
                    <Field data-invalid={!!errors.code} className="w-full max-w-56 gap-1.5">
                        <FieldLabel htmlFor="invoice-code" className="text-meta font-medium text-muted-foreground">Reference</FieldLabel>
                        <div className={inputShellClass}>
                            <span className="shrink-0 pl-3 font-semibold text-muted-foreground">INV-</span>
                            <Input
                                id="invoice-code"
                                {...register("code")}
                                aria-invalid={!!errors.code}
                                placeholder="0042"
                                className={cn(inputShellControlClass, "pl-0 font-semibold tabular-nums")}
                            />
                        </div>
                        <FieldError errors={[errors.code]} />
                    </Field>
                </header>

                <div className="grid grid-cols-1 gap-x-6 gap-y-6 @md/doc:grid-cols-2 @3xl/doc:grid-cols-[1.2fr_1fr_1fr]">
                    <Party label="Billed to" htmlFor="invoice-client" error={errors.clientId}>
                        <Controller
                            control={control}
                            name="clientId"
                            render={({ field, fieldState }) => (
                                <Select
                                    value={field.value}
                                    onValueChange={(nextClientId) => {
                                        field.onChange(nextClientId);
                                        const project = projects.find((p) => p.id === form.getValues("projectId"));
                                        applyClientDefaults(nextClientId, project?.currency || undefined);
                                    }}
                                >
                                    <SelectTrigger id="invoice-client" className="w-full" aria-invalid={fieldState.invalid}>
                                        <SelectValue placeholder="Choose a client" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {sortClients(clients).map((c) => (
                                            <SelectItem key={c.id} value={c.id}>
                                                {clientLabel(c)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                        {client && (
                            <div className="mt-2 flex flex-col px-1">
                                {client.email && <Line>{client.email}</Line>}
                                {client.address && <Line className="whitespace-pre-line">{[client.address, client.country].filter(Boolean).join(", ")}</Line>}
                                {client.vat_number && <Line>VAT: {client.vat_number}</Line>}
                            </div>
                        )}
                    </Party>

                    <div className="min-w-0">
                        <p className="text-meta font-medium text-muted-foreground">From</p>
                        <div className="mt-1.5 flex flex-col">
                            {from?.company_name || from?.full_name ? (
                                <>
                                    <span className="text-title font-semibold">{from.company_name || from.full_name}</span>
                                    {from.company_name && from.full_name && <Line>{from.full_name}</Line>}
                                    {from.address && <Line className="whitespace-pre-line">{from.address}</Line>}
                                    {from.tax_id && <Line>Tax ID: {from.tax_id}</Line>}
                                </>
                            ) : (
                                <Line>No business details yet.</Line>
                            )}
                            <Link href="/settings" className="mt-1 self-start text-meta font-semibold text-primary underline-offset-4 hover:underline">
                                Change in Settings
                            </Link>
                        </div>
                    </div>

                    <div className="grid min-w-0 content-start gap-3 @md/doc:col-span-2 @md/doc:grid-cols-2 @3xl/doc:col-span-1 @3xl/doc:grid-cols-1">
                        <Party label="Issued" htmlFor="invoice-issue-date" error={errors.issueDate}>
                            <Input id="invoice-issue-date" type="date" {...register("issueDate", { deps: ["dueDate"] })} aria-invalid={!!errors.issueDate} />
                        </Party>
                        <Party label="Due" htmlFor="invoice-due-date" error={errors.dueDate}>
                            <Input id="invoice-due-date" type="date" {...register("dueDate")} aria-invalid={!!errors.dueDate} />
                        </Party>
                    </div>

                    <div className="grid min-w-0 gap-3 @md/doc:col-span-2 @md/doc:grid-cols-[minmax(0,1fr)_10rem] @3xl/doc:col-span-3 @3xl/doc:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
                        <Party label="Project" htmlFor="invoice-project" error={errors.projectId}>
                            <Controller
                                control={control}
                                name="projectId"
                                render={({ field, fieldState }) => (
                                    <Select
                                        value={field.value}
                                        onValueChange={(projectId) => {
                                            field.onChange(projectId);
                                            // A milestone and expenses belong to their project; billing another project lets them go
                                            if (projectId !== defaults.projectId) {
                                                form.setValue("milestoneId", undefined);
                                                form.setValue("expenseIds", []);
                                            } else if (defaults.expenseIds?.length) {
                                                form.setValue("expenseIds", defaults.expenseIds);
                                            }
                                            const project = projects.find((p) => p.id === projectId);
                                            const options = { shouldDirty: true, shouldValidate: form.formState.isSubmitted };
                                            if (project?.client_id && clients.some((c) => c.id === project.client_id)) {
                                                form.setValue("clientId", project.client_id, options);
                                                applyClientDefaults(project.client_id, project.currency || undefined);
                                            }
                                            // A project bills in its own currency
                                            if (project?.currency && INVOICE_CURRENCIES.includes(project.currency as never)) {
                                                form.setValue("currency", project.currency as InvoiceFormValues["currency"], options);
                                            }
                                        }}
                                    >
                                        <SelectTrigger id="invoice-project" className="w-full" aria-invalid={fieldState.invalid}>
                                            <SelectValue placeholder="Choose a project" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {projects.map((p) => (
                                                <SelectItem key={p.id} value={p.id}>
                                                    {p.title}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </Party>
                        <Party label="Currency" htmlFor="invoice-currency" error={errors.currency} className="@3xl/doc:max-w-40">
                            <Controller
                                control={control}
                                name="currency"
                                render={({ field }) => (
                                    <Select value={field.value} onValueChange={field.onChange}>
                                        <SelectTrigger id="invoice-currency" className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {INVOICE_CURRENCIES.map((c) => (
                                                <SelectItem key={c} value={c}>{c}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </Party>
                    </div>
                </div>

                <section aria-labelledby="invoice-lines-title" className="grid gap-2">
                    <h3 id="invoice-lines-title" className="sr-only">Line items</h3>

                    {billedEntryCount > 0 && (
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-row bg-wr-soft px-3.5 py-2.5 text-body font-medium">
                            <span>
                                Billing {billedEntryCount} unbilled time {billedEntryCount === 1 ? "entry" : "entries"} ({billedHours.toFixed(2)} h).
                                {markedEntries?.length
                                    ? <> They&apos;ll be marked as invoiced when you create this invoice.</>
                                    : <> They&apos;ll stay not invoiced on the project.</>}
                            </span>
                            <button
                                type="button"
                                className="text-meta font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
                                onClick={() => form.setValue("timeEntryIds", markedEntries?.length ? [] : defaults.timeEntryIds ?? [])}
                            >
                                {markedEntries?.length ? "Don't mark them" : "Mark them after all"}
                            </button>
                        </div>
                    )}

                    {billedExpenseCount > 0 && (
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-row bg-wr-soft px-3.5 py-2.5 text-body font-medium">
                            <span>
                                Rebilling {billedExpenseCount} {billedExpenseCount === 1 ? "expense" : "expenses"} at cost.
                                {markedExpenses?.length
                                    ? <> {billedExpenseCount === 1 ? "It's" : "They're"} marked as rebilled when you create this invoice.</>
                                    : <> {billedExpenseCount === 1 ? "It stays" : "They stay"} to rebill on the project.</>}
                            </span>
                            <button
                                type="button"
                                className="text-meta font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
                                onClick={() => form.setValue("expenseIds", markedExpenses?.length ? [] : defaults.expenseIds ?? [])}
                            >
                                {markedExpenses?.length ? `Don't mark ${billedExpenseCount === 1 ? "it" : "them"}` : `Mark ${billedExpenseCount === 1 ? "it" : "them"} after all`}
                            </button>
                        </div>
                    )}

                    {!isEdit && defaults.feeLine && (
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-row bg-wr-soft px-3.5 py-2.5 text-body font-medium">
                            <span>
                                {defaults.feeLine.summary}
                                {milestoneId ? " It shows as invoiced on the project once you create this." : ""}
                            </span>
                            {milestoneId && (
                                <button
                                    type="button"
                                    className="text-meta font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
                                    onClick={() => form.setValue("milestoneId", undefined)}
                                >
                                    Don&apos;t link the milestone
                                </button>
                            )}
                        </div>
                    )}

                    {/* Column heads, as the document prints them */}
                    <div aria-hidden className="hidden grid-cols-[minmax(0,1fr)_5rem_6.5rem_8rem_7rem_2.25rem] gap-2 border-b pb-2.5 text-meta font-semibold text-muted-foreground @3xl/doc:grid">
                        <span>Item</span>
                        <span className="text-right">Qty</span>
                        <span>Unit</span>
                        <span className="text-right">Rate</span>
                        <span className="text-right">Amount</span>
                        <span />
                    </div>

                    <div ref={lineListRef} className="flex flex-col">
                        {fields.map((item, index) => {
                            const itemErrors = errors.lineItems?.[index];
                            return (
                                <div key={item.id} data-flip={item.id} className="flex flex-col gap-1 border-b py-3">
                                    {/* Phones: the item, then qty · unit · rate, then the amount */}
                                    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-2 @3xl/doc:grid-cols-[minmax(0,1fr)_5rem_6.5rem_8rem_7rem_2.25rem]">
                                        <Input
                                            {...register(`lineItems.${index}.description`)}
                                            aria-label={`Line item ${index + 1} description`}
                                            aria-invalid={!!itemErrors?.description}
                                            placeholder="What you did"
                                            className="col-span-3 font-semibold @3xl/doc:col-span-1"
                                        />
                                        <Input
                                            type="number"
                                            min={0}
                                            step="any"
                                            {...register(`lineItems.${index}.quantity`, { valueAsNumber: true })}
                                            aria-label={`Line item ${index + 1} quantity`}
                                            aria-invalid={!!itemErrors?.quantity}
                                            placeholder="Qty"
                                            className="text-right tabular-nums"
                                        />
                                        <Controller
                                            control={control}
                                            name={`lineItems.${index}.unit`}
                                            render={({ field }) => (
                                                <Select value={field.value} onValueChange={field.onChange}>
                                                    <SelectTrigger className="w-full" aria-label={`Line item ${index + 1} unit`}>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {LINE_ITEM_UNITS.map((u) => (
                                                            <SelectItem key={u} value={u}>
                                                                {u}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                        <div className={inputShellClass}>
                                            <span className="shrink-0 pl-2.5 text-muted-foreground">{currencySymbol(currency)}</span>
                                            <Input
                                                type="number"
                                                min={0}
                                                step="any"
                                                {...register(`lineItems.${index}.unitPrice`, { valueAsNumber: true })}
                                                aria-label={`Line item ${index + 1} rate`}
                                                aria-invalid={!!itemErrors?.unitPrice}
                                                className={cn(inputShellControlClass, "pl-1 text-right tabular-nums")}
                                                placeholder="0"
                                            />
                                        </div>
                                        <output
                                            aria-label={`Line item ${index + 1} amount`}
                                            className="col-span-2 pl-1 text-body font-semibold tabular-nums @3xl/doc:col-span-1 @3xl/doc:pr-1 @3xl/doc:text-right"
                                        >
                                            {formatMoney(lineTotals[index] ?? 0, currency)}
                                        </output>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => remove(index)}
                                            className="size-9 justify-self-end rounded-control text-muted-foreground hover:text-wr-late"
                                            aria-label={`Remove line item ${index + 1}`}
                                        >
                                            <XIcon className="size-4" />
                                        </Button>
                                    </div>
                                    <FieldError
                                        className="px-1"
                                        errors={[itemErrors?.description, itemErrors?.quantity, itemErrors?.unit, itemErrors?.unitPrice].filter(Boolean)}
                                    />
                                </div>
                            );
                        })}
                    </div>
                    <FieldError className="px-1" errors={[{ message: errors.lineItems?.root?.message ?? errors.lineItems?.message }]} />

                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => append(newLineItem(isEdit ? 0 : defaultHourlyRate))}
                        className="h-11 justify-self-start rounded-control px-3 text-body font-semibold text-primary"
                    >
                        <PlusIcon aria-hidden />
                        Add a line
                    </Button>
                </section>

                <div className="ml-auto grid w-full max-w-96 gap-3">
                <dl className="grid grid-cols-[1fr_auto] items-center gap-y-2.5 *:[dd]:pl-4 text-body font-medium tabular-nums">
                    <dt className="text-muted-foreground">Subtotal</dt>
                    <dd className="text-right">{formatMoney(subtotal, currency)}</dd>
                    <dt className="text-muted-foreground">
                        <label htmlFor="invoice-discount">Discount</label>
                    </dt>
                    <dd className="flex items-center justify-end gap-1.5">
                        <Input
                            id="invoice-discount"
                            type="number"
                            min={0}
                            step="any"
                            {...register("discountValue", { valueAsNumber: true })}
                            aria-invalid={!!errors.discountValue}
                            className="h-9 w-20 text-right tabular-nums"
                            placeholder="0"
                        />
                        <Controller
                            control={control}
                            name="discountType"
                            render={({ field }) => (
                                <Select
                                    value={field.value}
                                    onValueChange={(value) => {
                                        field.onChange(value);
                                        if (form.formState.isSubmitted) form.trigger("discountValue");
                                    }}
                                >
                                    <SelectTrigger size="sm" className="w-20 data-[size=sm]:h-9" aria-label="Discount type">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="percent">%</SelectItem>
                                        <SelectItem value="flat">{currencySymbol(currency)}</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </dd>
                    {errors.discountValue && (
                        <dd className="col-span-2">
                            <FieldError className="text-right" errors={[errors.discountValue]} />
                        </dd>
                    )}
                    <dt>
                        <Input
                            {...register("taxLabel")}
                            aria-label="Tax name"
                            aria-invalid={!!errors.taxLabel}
                            placeholder="Tax"
                            maxLength={40}
                            className="h-9 w-32 min-w-0"
                        />
                    </dt>
                    <dd className="flex items-center justify-end gap-1.5">
                        <span className={cn(inputShellClass, "h-9 w-20 shrink-0")}>
                            <Input
                                type="number"
                                min={0}
                                max={100}
                                step="any"
                                {...register("taxRate", { setValueAs: (v) => (v === "" || v === null ? 0 : Number(v)) })}
                                aria-label="Tax rate, percent"
                                aria-invalid={!!errors.taxRate}
                                className={cn(inputShellControlClass, "pr-0.5 text-right tabular-nums")}
                                placeholder="0"
                            />
                            <span className="pr-2.5 text-body text-muted-foreground" aria-hidden>%</span>
                        </span>
                        <span className="min-w-20 text-right">{formatMoney(taxAmount, currency)}</span>
                    </dd>
                    {(errors.taxRate || errors.taxLabel) && (
                        <dd className="col-span-2">
                            <FieldError className="text-right" errors={[errors.taxRate, errors.taxLabel]} />
                        </dd>
                    )}
                    <dt className="mt-1 border-t pt-3 text-heading font-bold">Total due</dt>
                    <dd className="mt-1 border-t pt-3 text-right text-heading font-bold">{formatMoney(total, currency)}</dd>
                </dl>
                <Field data-invalid={!!errors.taxNote} className="gap-1.5">
                    <FieldLabel htmlFor="invoice-tax-note" className="text-meta font-medium text-muted-foreground">
                        Tax note <span className="font-medium">Optional</span>
                    </FieldLabel>
                    <Input id="invoice-tax-note" {...register("taxNote")} aria-invalid={!!errors.taxNote} maxLength={500} placeholder="Printed under the total" />
                    {client?.tax_treatment === "reverse_charge" && (
                        <p className="text-meta font-medium text-muted-foreground">
                            {clientName(client)} is reverse charge: they account for the tax, so none is added here.
                        </p>
                    )}
                    {client?.tax_treatment === "exempt" && (
                        <p className="text-meta font-medium text-muted-foreground">{clientName(client)} is set as exempt from tax.</p>
                    )}
                    <FieldError errors={[errors.taxNote]} />
                </Field>
                </div>

                <Field data-invalid={!!errors.notes}>
                    <FieldLabel htmlFor="invoice-notes" className="text-meta font-medium text-muted-foreground">Notes to your client</FieldLabel>
                    <Textarea
                        id="invoice-notes"
                        {...register("notes")}
                        aria-invalid={!!errors.notes}
                        placeholder="A thank-you, or anything else for this invoice. How to pay comes from Settings."
                        className="min-h-28 resize-y"
                    />
                    <FieldError errors={[errors.notes]} />
                </Field>

                <FieldError errors={[errors.root?.server]} />
            </form>

            <StickyActions>{actions}</StickyActions>

            <DialogExit value={invoice ? pendingRevision : null}>
                {(revision, open) => invoice && (
                <AlertDialog open={open} onOpenChange={(next) => !next && !isPending && setPendingRevision(null)}>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Revise {invoiceRef(invoice.code)}?</AlertDialogTitle>
                            <AlertDialogDescription>
                                {clientName(client, "Your client")} already has this invoice. It will show as revised today
                                {invoice.share_token ? ", and its share link opens the new version" : ""}. Let them know what changed.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={isPending}>Keep editing</AlertDialogCancel>
                            <Button type="button" disabled={isPending} pending={isPending} onClick={() => save(revision, true)}>
                                {isPending ? "Saving…" : "Save revision"}
                            </Button>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
                )}
            </DialogExit>
        </div>
    );
}

/** A labelled block in the invoice's header grid, as `Party` is in the document. */
function Party({ label, htmlFor, error, className, children }: {
    label: string;
    htmlFor: string;
    error?: { message?: string };
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <Field data-invalid={!!error} className={cn("min-w-0 gap-1.5", className)}>
            <FieldLabel htmlFor={htmlFor} className="text-meta font-medium text-muted-foreground">{label}</FieldLabel>
            {children}
            <FieldError errors={[error]} />
        </Field>
    );
}

function Line({ children, className }: { children: React.ReactNode; className?: string }) {
    return <span className={cn("text-body font-medium text-muted-foreground", className)}>{children}</span>;
}
