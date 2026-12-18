"use client";

import { useId, useState, useTransition } from "react";
import { PlusIcon } from "lucide-react";
import { createClientInPlace } from "@/lib/actions/clients";
import { useServerAction } from "@/hooks/use-server-action";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/** Radix Select can't use an empty value, so "New client…" needs its own. */
export const NEW_CLIENT_VALUE = "__new_client__";

/**
 * Adds a client in the middle of another form, without leaving it: what's already typed stays put.
 * It sits inside that form, so it is a group of fields rather than a form of its own; Enter in
 * any of them adds the client instead of submitting the outer form.
 */
export function InlineClientCreator({ onCreated, onCancel }: {
    onCreated: (clientId: string) => void;
    /** Omitted when there's no client to fall back to, so adding one is the only way on. */
    onCancel?: () => void;
}) {
    const id = useId();
    const [values, setValues] = useState({ name: "", company: "", email: "" });
    const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const [create] = useServerAction(createClientInPlace);

    const set = (key: keyof typeof values) => (event: React.ChangeEvent<HTMLInputElement>) =>
        setValues((current) => ({ ...current, [key]: event.target.value }));

    const add = () =>
        startTransition(async () => {
            setFormError(null);
            const result = await create(values);
            if (result.ok && result.id) return onCreated(result.id);
            setErrors(result.fieldErrors ?? {});
            if (!result.fieldErrors) setFormError(result.error ?? "Couldn't add this client. Please try again.");
        });

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        add();
    };

    return (
        <fieldset className="grid gap-3 rounded-control bg-muted/60 p-3.5" aria-describedby={`${id}-note`}>
            <legend className="sr-only">New client</legend>
            <p id={`${id}-note`} className="text-meta font-medium text-muted-foreground">
                A new client, added now. Their address and other details can follow on their page.
            </p>
            <Field data-invalid={!!errors.name}>
                <FieldLabel htmlFor={`${id}-name`}>Contact name</FieldLabel>
                <Input id={`${id}-name`} autoFocus autoComplete="off" value={values.name} onChange={set("name")} onKeyDown={onKeyDown} aria-invalid={!!errors.name} />
                <FieldError errors={errors.name?.map((message) => ({ message }))} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
                <Field data-invalid={!!errors.company}>
                    <FieldLabel htmlFor={`${id}-company`}>Company <span className="font-medium text-muted-foreground">Optional</span></FieldLabel>
                    <Input id={`${id}-company`} autoComplete="off" value={values.company} onChange={set("company")} onKeyDown={onKeyDown} />
                    <FieldError errors={errors.company?.map((message) => ({ message }))} />
                </Field>
                <Field data-invalid={!!errors.email}>
                    <FieldLabel htmlFor={`${id}-email`}>Email <span className="font-medium text-muted-foreground">Optional</span></FieldLabel>
                    <Input id={`${id}-email`} type="email" autoComplete="off" value={values.email} onChange={set("email")} onKeyDown={onKeyDown} aria-invalid={!!errors.email} />
                    <FieldError errors={errors.email?.map((message) => ({ message }))} />
                </Field>
            </div>
            {formError && <FieldError>{formError}</FieldError>}
            <div className="flex justify-end gap-2">
                {onCancel && (
                    <Button type="button" variant="ghost" onClick={onCancel}>
                        Cancel
                    </Button>
                )}
                <Button type="button" variant="outline" onClick={add} disabled={isPending} pending={isPending}>
                    <PlusIcon aria-hidden />
                    {isPending ? "Adding…" : "Add client"}
                </Button>
            </div>
        </fieldset>
    );
}
