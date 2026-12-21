"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { PlusIcon, UserPlusIcon } from "lucide-react";
import { Client } from "@/types";
import { handleCreateProject } from "@/lib/actions/projects";
import { useServerAction } from "@/hooks/use-server-action";
import { clientsQuery } from "@/lib/queries/clients";
import { profileQuery } from "@/lib/queries/account";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import { projectFormSchema } from "@/lib/schemas/project";
import { clientLabel, sortClients } from "@/lib/helpers/clients";
import { Button } from "@/components/ui/button";
import { ChoiceChips } from "@/components/choice-chips";
import { InlineClientCreator, NEW_CLIENT_VALUE } from "@/components/inline-client-creator";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { CURRENCIES, DEFAULT_PROJECT_COLOR, type ProjectFormValues } from "./form";

const DEFAULT_VALUES: ProjectFormValues = {
    title: "",
    description: "",
    outOfScope: "",
    category: "",
    color: DEFAULT_PROJECT_COLOR,
    tags: "",
    status: "active",
    priority: "medium",
    currency: "USD",
    billingType: "fixed",
    hourlyRate: 0,
    value: 0,
    budget: 0,
    estimatedHours: 0,
    startDate: "",
    dueDate: "",
    completedDate: "",
    clientId: "",
};

/**
 * Starting a project asks only what you know on day one. Description, budget, estimates, tags
 * and colour can be added from the project's Edit page later.
 */
export function CreateProjectDialog({ trigger, clientId, open: openProp, onOpenChange }: {
    /** The button that opens the dialog. Leave it out when something else opens it, such as the rail's New menu. */
    trigger?: ReactNode;
    /** Pre-selects this client, e.g. when opened from a client page. */
    clientId?: string;
    /** Controlled, for opening the dialog from elsewhere too, such as a phone menu. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}) {
    const [openState, setOpenState] = useState(false);
    const open = openProp ?? openState;
    const setOpen = onOpenChange ?? setOpenState;
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>New project</DialogTitle>
                    <DialogDescription>The essentials only. Everything else can be added later.</DialogDescription>
                </DialogHeader>
                <CreateProjectLoader clientId={clientId} />
            </DialogContent>
        </Dialog>
    );
}

function CreateProjectLoader({ clientId }: { clientId?: string }) {
    const { data: clients } = useQuery(clientsQuery);
    const { data: profile } = useQuery(profileQuery);

    if (!clients || profile === undefined) return <CreateProjectFormFallback />;

    const rate = Number(profile?.hourly_rate);
    return (
        <CreateProjectForm
            clients={clients}
            currency={profile?.currency || "USD"}
            hourlyRate={Number.isFinite(rate) && rate > 0 ? rate : 0}
            clientId={clients.some((c) => c.id === clientId) ? clientId : undefined}
        />
    );
}

function CreateProjectFormFallback() {
    return (
        <div className="flex flex-col gap-5 py-2" aria-busy="true">
            {[...Array(4)].map((_, i) => (
                <div key={i} className="flex flex-col gap-1.5">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-9 w-full rounded-md" />
                </div>
            ))}
        </div>
    );
}

function CreateProjectForm({ clients, currency, hourlyRate = 0, clientId = "" }: {
    clients: Client[];
    currency: string;
    /** Profile rate, used as the starting point for hourly projects. */
    hourlyRate?: number;
    clientId?: string;
}) {
    const [isPending, startTransition] = useTransition();
    const [createProject] = useServerAction(handleCreateProject);
    // A client billed in its own currency gets projects in it; your business currency fills the gap
    const currencyFor = (id: string) => clients.find((c) => c.id === id)?.currency || currency;
    const form = useForm<ProjectFormValues>({
        resolver: zodResolver(projectFormSchema),
        defaultValues: { ...DEFAULT_VALUES, currency: currencyFor(clientId), clientId, hourlyRate, startDate: new Date().toISOString().slice(0, 10) },
    });
    const { register, control, setValue, getFieldState, formState: { errors } } = form;
    const [billingType, selectedCurrency, selectedClientId] = useWatch({ control, name: ["billingType", "currency", "clientId"] });
    // With no clients yet, adding one is the first step; otherwise it opens from the picker
    const [addingClient, setAddingClient] = useState(clients.length === 0);

    // Picking a client brings its currency, unless you've already chosen one yourself
    useEffect(() => {
        if (!selectedClientId || getFieldState("currency").isDirty) return;
        setValue("currency", clients.find((c) => c.id === selectedClientId)?.currency || currency);
    }, [selectedClientId, clients, currency, getFieldState, setValue]);

    // Your default rate only carries over in its own currency: in another one the rate starts empty
    // and has to be set, so a USD rate never turns up as £85 or €85
    useEffect(() => {
        if (getFieldState("hourlyRate").isDirty) return;
        setValue("hourlyRate", selectedCurrency === currency ? hourlyRate : 0);
    }, [selectedCurrency, currency, hourlyRate, getFieldState, setValue]);

    const submit = form.handleSubmit((values) =>
        startTransition(async () => {
            // A fixed-fee project has no rate of its own yet; time on it is valued at your default
            // rate until one is set on its Edit page
            const result = await createProject(values.billingType === "fixed" ? { ...values, hourlyRate: 0 } : values);
            applyServerErrors(form.setError, result);
        })
    );

    return (
        <form onSubmit={submit} noValidate>
            <FieldGroup className="py-2">
                <Field data-invalid={!!errors.title}>
                    <FieldLabel htmlFor="quick-title">Title</FieldLabel>
                    <Input id="quick-title" placeholder="e.g. Brand refresh" autoFocus aria-invalid={!!errors.title} {...register("title")} />
                    <FieldError errors={[errors.title]} />
                </Field>

                <Controller
                    control={control}
                    name="clientId"
                    render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                            <FieldLabel htmlFor="quick-client">Client</FieldLabel>
                            {addingClient ? (
                                <InlineClientCreator
                                    onCreated={(id) => {
                                        field.onChange(id);
                                        setAddingClient(false);
                                    }}
                                    onCancel={clients.length > 0 ? () => setAddingClient(false) : undefined}
                                />
                            ) : (
                                <Select
                                    value={field.value}
                                    onValueChange={(value) => (value === NEW_CLIENT_VALUE ? setAddingClient(true) : field.onChange(value))}
                                >
                                    <SelectTrigger id="quick-client" className="w-full" aria-invalid={fieldState.invalid}>
                                        <SelectValue placeholder="Who is this for?" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {sortClients(clients).map((client) => (
                                            <SelectItem key={client.id} value={client.id}>{clientLabel(client)}</SelectItem>
                                        ))}
                                        <SelectItem value={NEW_CLIENT_VALUE} className="font-semibold text-primary">
                                            <UserPlusIcon aria-hidden />
                                            New client…
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                            <FieldError errors={[fieldState.error]} />
                        </Field>
                    )}
                />

                <Controller
                    control={control}
                    name="billingType"
                    render={({ field }) => (
                        <Field>
                            <FieldLabel id="new-project-billing-label">How you&apos;ll bill it</FieldLabel>
                            <ChoiceChips
                                labelledBy="new-project-billing-label"
                                value={field.value}
                                onChange={field.onChange}
                                options={[{ value: "fixed", label: "Fixed fee" }, { value: "hourly", label: "Hourly" }]}
                            />
                        </Field>
                    )}
                />

                <div className="grid grid-cols-[110px_1fr] gap-3">
                    <Controller
                        control={control}
                        name="currency"
                        render={({ field }) => (
                            <Field>
                                <FieldLabel htmlFor="quick-currency">Currency</FieldLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger id="quick-currency" className="w-full"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {CURRENCIES.map((code) => <SelectItem key={code} value={code}>{code}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </Field>
                        )}
                    />
                    {billingType === "hourly" ? (
                        <Field data-invalid={!!errors.hourlyRate}>
                            <FieldLabel htmlFor="quick-rate">Hourly rate ({selectedCurrency})</FieldLabel>
                            <Input id="quick-rate" type="number" min={0} step="any" aria-invalid={!!errors.hourlyRate} {...register("hourlyRate", { valueAsNumber: true })} />
                            <FieldError errors={[errors.hourlyRate]} />
                        </Field>
                    ) : (
                        <Field data-invalid={!!errors.value}>
                            <FieldLabel htmlFor="quick-fee">Fee ({selectedCurrency})</FieldLabel>
                            <Input id="quick-fee" type="number" min={0} step="any" aria-invalid={!!errors.value} {...register("value", { valueAsNumber: true })} />
                            <FieldError errors={[errors.value]} />
                        </Field>
                    )}
                </div>

                <Field data-invalid={!!errors.dueDate}>
                    <FieldLabel htmlFor="quick-due">Due date (optional)</FieldLabel>
                    <Input id="quick-due" type="date" className="max-w-48" aria-invalid={!!errors.dueDate} {...register("dueDate")} />
                    <FieldError errors={[errors.dueDate]} />
                </Field>

                <FieldError errors={[errors.root?.server]} />
            </FieldGroup>

            <DialogFooter className="mt-4">
                <DialogClose asChild>
                    <Button type="button" variant="outline">
                        Cancel
                    </Button>
                </DialogClose>
                <Button type="submit" disabled={isPending} pending={isPending}>
                    <PlusIcon aria-hidden />
                    {isPending ? "Creating…" : "Create project"}
                </Button>
            </DialogFooter>
        </form>
    );
}
