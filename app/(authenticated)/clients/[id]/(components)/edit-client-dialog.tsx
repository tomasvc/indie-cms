"use client";

import { useState } from "react";
import { PencilIcon } from "lucide-react";
import { headerActionClass } from "@/components/workroom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormAction } from "@/hooks/use-form-action";
import { handleUpdateClient } from "@/lib/actions/clients";
import { CURRENCY_OPTIONS } from "@/lib/constants/profile";
import { DEFAULT_PAYMENT_TERMS_DAYS } from "@/lib/helpers/invoices";
import { DEFAULT_CURRENCY_CHOICE } from "@/lib/schemas/client";
import type { Client } from "@/types";

const TAX_TREATMENT_LABELS = { standard: "Standard", reverse_charge: "Reverse charge", exempt: "Exempt" } as const;

const CONTACT_FIELDS = [
    { name: "name", label: "Contact name", type: "text" },
    { name: "company", label: "Company (optional)", type: "text" },
    { name: "email", label: "Email", type: "email" },
    { name: "phone", label: "Phone", type: "tel" },
    { name: "website", label: "Website", type: "url", placeholder: "https://" },
] as const;
const ADDRESS_FIELDS = [
    { name: "country", label: "Country", type: "text" },
    { name: "vat_number", label: "VAT number", type: "text" },
] as const;
type TextField = (typeof CONTACT_FIELDS)[number] | (typeof ADDRESS_FIELDS)[number];

export function EditClientDialog({ client, trigger, open: controlledOpen, onOpenChange }: { client: Client; trigger?: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void }) {
    const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
    const open = controlledOpen ?? uncontrolledOpen;
    const setOpen = onOpenChange ?? setUncontrolledOpen;
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ?? (
                    <Button variant="outline" className={headerActionClass}>
                        <PencilIcon aria-hidden />
                        Edit
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                {/* The content mounts with each opening, so the form starts fresh; it stays while the dialog animates out */}
                <EditClientForm client={client} onSaved={() => setOpen(false)} />
            </DialogContent>
        </Dialog>
    );
}

function EditClientForm({ client, onSaved }: { client: Client; onSaved: () => void }) {
    const { state, isPending, onSubmit, errors } = useFormAction(handleUpdateClient, { onSuccess: onSaved });
    const value = (name: TextField["name"]) => {
        const raw = client[name as keyof Client];
        if (!raw) return "";
        return String(raw);
    };

    const textField = (field: TextField) => (
        <Field key={field.name} data-invalid={!!errors(field.name)}>
            <FieldLabel htmlFor={`client-${field.name}`}>{field.label}</FieldLabel>
            <Input
                id={`client-${field.name}`}
                name={field.name}
                type={field.type}
                defaultValue={value(field.name)}
                placeholder={"placeholder" in field ? field.placeholder : undefined}
                aria-invalid={!!errors(field.name)}
            />
            <FieldError errors={errors(field.name)} />
        </Field>
    );

    return (
        <form onSubmit={onSubmit} noValidate>
            <input type="hidden" name="id" value={client.id} />
            <DialogHeader>
                <DialogTitle>Edit client</DialogTitle>
                <DialogDescription>Contact details here appear on your invoices to this client.</DialogDescription>
            </DialogHeader>
            {/* Three groups, each under its own title: more space between them than inside them */}
            <FieldGroup className="my-5 gap-7">
                <Section title="Contact">
                    {CONTACT_FIELDS.map((field) => textField(field))}
                    <Field data-invalid={!!errors("status")}>
                        <FieldLabel htmlFor="client-status">Status</FieldLabel>
                        <Select name="status" defaultValue={client.status}>
                            <SelectTrigger id="client-status"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="lead">Lead</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                        </Select>
                        <FieldError errors={errors("status")} />
                    </Field>
                </Section>
                <Section title="Invoice address" description="Printed under Billed to on every invoice.">
                    <Field className="sm:col-span-2" data-invalid={!!errors("address")}>
                        <FieldLabel htmlFor="client-address">Billing address</FieldLabel>
                        <Textarea id="client-address" name="address" rows={3} defaultValue={client.address ?? ""} aria-invalid={!!errors("address")} />
                        <FieldError errors={errors("address")} />
                    </Field>
                    {ADDRESS_FIELDS.map((field) => textField(field))}
                </Section>
                <Section title="Billing" description="New invoices to this client start with these. Leave them as they are to use your Settings.">
                    <Field data-invalid={!!errors("currency")}>
                        <FieldLabel htmlFor="client-currency">Currency</FieldLabel>
                        <Select name="currency" defaultValue={client.currency || DEFAULT_CURRENCY_CHOICE}>
                            <SelectTrigger id="client-currency"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value={DEFAULT_CURRENCY_CHOICE}>Your default</SelectItem>
                                {CURRENCY_OPTIONS.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldError errors={errors("currency")} />
                    </Field>
                    <Field data-invalid={!!errors("payment_terms_days")}>
                        <FieldLabel htmlFor="client-terms">Payment terms</FieldLabel>
                        <div className="relative">
                            <Input
                                id="client-terms"
                                name="payment_terms_days"
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={365}
                                step={1}
                                defaultValue={client.payment_terms_days ?? ""}
                                placeholder={String(DEFAULT_PAYMENT_TERMS_DAYS)}
                                aria-invalid={!!errors("payment_terms_days")}
                                className="pr-14 tabular-nums"
                            />
                            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-body text-muted-foreground" aria-hidden>days</span>
                        </div>
                        <FieldError errors={errors("payment_terms_days")} />
                    </Field>
                    <Field className="sm:col-span-2" data-invalid={!!errors("tax_treatment")}>
                        <FieldLabel htmlFor="client-tax">Tax</FieldLabel>
                        <Select name="tax_treatment" defaultValue={client.tax_treatment ?? "standard"}>
                            <SelectTrigger id="client-tax"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {Object.entries(TAX_TREATMENT_LABELS).map(([value, label]) => (
                                    <SelectItem key={value} value={value}>{label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FieldDescription>
                            Standard adds your tax rate from Settings. Reverse charge adds none and prints your reverse-charge
                            statement, for business clients abroad who account for the tax themselves. Exempt adds none.
                        </FieldDescription>
                        <FieldError errors={errors("tax_treatment")} />
                    </Field>
                </Section>
                {state.error && !state.fieldErrors && <FieldError>{state.error}</FieldError>}
            </FieldGroup>
            <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline">Cancel</Button>
                </DialogClose>
                <Button type="submit" disabled={isPending} pending={isPending}>{isPending ? "Saving…" : "Save client"}</Button>
            </DialogFooter>
        </form>
    );
}

/** One titled group of fields: a hairline and title above, two columns from `sm`. */
function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
    return (
        <fieldset className="grid gap-4 border-t pt-5 first:border-t-0 first:pt-0 sm:grid-cols-2">
            {/* Floated, the legend is an ordinary grid item below the hairline rather than set into it */}
            <legend className="float-left w-full text-title font-bold sm:col-span-2">{title}</legend>
            {description && <p className="-mt-3 text-meta font-medium text-muted-foreground sm:col-span-2">{description}</p>}
            {children}
        </fieldset>
    );
}
