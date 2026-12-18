import { Controller, useFormContext, useWatch } from "react-hook-form"
import { FieldGroup, Field, FieldLabel, FieldError } from "@/components/ui/field"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Client } from "@/types"
import type { ProjectFormValues } from "./types"
import { clientLabel, sortClients } from "@/lib/helpers/clients"

export const FormClient = ({ clients }: { clients: Client[] }) => {
    const { control } = useFormContext<ProjectFormValues>();
    const clientId = useWatch({ control, name: "clientId" });
    const linkedClient = clients.find((c) => c.id === clientId);

    return (
        <div className="max-w-2xl space-y-6">
            <FieldGroup>
                <Controller
                    control={control}
                    name="clientId"
                    render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                            <FieldLabel htmlFor="project-client">Client</FieldLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger id="project-client" className="w-full" aria-invalid={fieldState.invalid}>
                                    <SelectValue placeholder="Select a client" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sortClients(clients).map((c) => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {clientLabel(c)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FieldError errors={[fieldState.error]} />
                        </Field>
                    )}
                />
                {linkedClient && (
                    <p className="-mt-3 text-meta font-medium text-muted-foreground">
                        {linkedClient.email || "No email on file for this client yet."}
                    </p>
                )}
            </FieldGroup>
        </div>
    )
}
