"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CopyIcon, MailIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { clientName, shortDate } from "@/components/workroom";
import { useFormAction } from "@/hooks/use-form-action";
import { useServerAction } from "@/hooks/use-server-action";
import { enableInvoiceSharing, markInvoiceSent, recordInvoiceReminder } from "@/lib/actions/invoices";
import { amountReceived, invoiceBalance, invoiceRef } from "@/lib/helpers/invoices";
import { composeInvoiceEmail, mailtoHref, type InvoiceEmailMode } from "@/lib/helpers/invoice-email";
import { todayISO } from "@/lib/money";
import { profileQuery } from "@/lib/queries/account";
import { clientsQuery } from "@/lib/queries/clients";
import { projectsQuery } from "@/lib/queries/projects";
import type { Invoice } from "@/types";

const shareUrl = (token: string) => `${window.location.origin}/share/invoice/${token}`;

/**
 * Sends or chases an invoice from the user's own email app. The message is drafted from the
 * invoice, the client and Settings, and stays editable. Opening the email app proves nothing was
 * sent, so recording the send (or the reminder) is a separate, explicit step afterwards.
 */
export function SendInvoiceDialog({ invoice, mode, locale = "en", open = true, onOpenChange }: {
    invoice: Invoice;
    mode: InvoiceEmailMode;
    locale?: string;
    /** False while it animates closed (see DialogExit). */
    open?: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const today = todayISO();
    const { data: profile } = useQuery(profileQuery);
    const { data: clients } = useQuery(clientsQuery);
    const { data: projects } = useQuery(projectsQuery);
    const client = clients?.find((c) => c.id === invoice.client_id) ?? null;
    const project = projects?.find((p) => p.id === invoice.project_id)?.title ?? null;

    // The email carries a read-only link, so the client can open the invoice without an attachment
    const [createdToken, setCreatedToken] = useState<string | null>(null);
    const [linkFailed, setLinkFailed] = useState(false);
    const [runEnableSharing] = useServerAction(enableInvoiceSharing);
    const asked = useRef(false);
    const token = invoice.share_token ?? createdToken;
    const link = token ? shareUrl(token) : null;
    useEffect(() => {
        if (invoice.share_token || asked.current) return;
        asked.current = true;
        runEnableSharing(invoice.id).then(
            (result) => (result.token ? setCreatedToken(result.token) : setLinkFailed(true)),
            () => setLinkFailed(true)
        );
    }, [invoice.id, invoice.share_token, runEnableSharing]);

    const draft = composeInvoiceEmail({
        mode,
        invoice: {
            code: invoice.code,
            currency: invoice.currency || "USD",
            total: Number(invoice.total),
            balance: invoiceBalance(invoice),
            received: amountReceived(invoice),
            due_date: invoice.due_date,
        },
        client,
        sender: profile ?? null,
        project,
        link,
        locale,
        today,
    });

    // Edited fields keep the user's words; untouched ones follow the draft (e.g. once the link arrives)
    const [to, setTo] = useState<string | null>(null);
    const [subject, setSubject] = useState<string | null>(null);
    const [body, setBody] = useState<string | null>(null);
    const address = to ?? client?.email ?? "";
    const message = { subject: subject ?? draft.subject, body: body ?? draft.body };
    const [drafted, setDrafted] = useState(false);

    const record = useFormAction(mode === "send" ? markInvoiceSent : recordInvoiceReminder, {
        onSuccess: () => {
            onOpenChange(false);
            toast(mode === "send" ? `${invoiceRef(invoice.code)} marked as sent` : "Reminder recorded", {
                description: mode === "send" ? "Its due date now counts." : `Last contact with ${clientName(client, "the client")} is today.`,
            });
        },
    });

    function openEmailApp() {
        window.location.href = mailtoHref(address, message.subject, message.body);
        setDrafted(true);
    }

    async function copyMessage() {
        try {
            await navigator.clipboard.writeText(`${message.subject}\n\n${message.body}`);
            toast("Message copied", { description: "Paste it into an email to your client." });
        } catch {
            toast("Couldn't copy the message", { description: "Select the text and copy it by hand." });
        }
        setDrafted(true);
    }

    const verb = mode === "send" ? "Send" : "Chase";
    const lastReminder = invoice.last_reminded_at ? shortDate(invoice.last_reminded_at.slice(0, 10), locale, today) : null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{verb} {invoiceRef(invoice.code)}</DialogTitle>
                    <DialogDescription>
                        {mode === "send"
                            ? "A message to go with the invoice, written from its details. Change anything before it goes."
                            : lastReminder
                              ? `A reminder for what's still owed. The last one went out ${lastReminder}.`
                              : "A friendly reminder for what's still owed. Change anything before it goes."}
                    </DialogDescription>
                </DialogHeader>
                <FieldGroup className="my-2">
                    <Field>
                        <FieldLabel htmlFor="send-to">To</FieldLabel>
                        <Input id="send-to" type="email" value={address} onChange={(event) => setTo(event.target.value)} placeholder="client@example.com" />
                        {!client?.email && (
                            <FieldDescription>
                                No email saved for {clientName(client, "this client")}.{" "}
                                {client && <Link href={`/clients/${client.id}`} className="font-semibold text-foreground underline underline-offset-4">Add one to their details</Link>}
                            </FieldDescription>
                        )}
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="send-subject">Subject</FieldLabel>
                        <Input id="send-subject" value={message.subject} onChange={(event) => setSubject(event.target.value)} />
                    </Field>
                    <Field>
                        <FieldLabel htmlFor="send-body">Message</FieldLabel>
                        <Textarea id="send-body" value={message.body} onChange={(event) => setBody(event.target.value)} rows={11} className="min-h-56 text-body leading-relaxed" />
                        <FieldDescription>
                            {linkFailed
                                ? "Couldn't create a view link, so the message goes without one. Print the invoice to PDF and attach it instead."
                                : link
                                  ? "The link opens a read-only copy of the invoice. Stop sharing it from More at any time."
                                  : "Adding a link to view the invoice…"}
                        </FieldDescription>
                    </Field>
                </FieldGroup>

                {drafted ? (
                    <form onSubmit={record.onSubmit} className="grid gap-3 rounded-card bg-muted/60 p-4" aria-live="polite">
                        <input type="hidden" name="id" value={invoice.id} />
                        <p className="text-body font-medium">
                            {mode === "send"
                                ? "Once it's gone, mark the invoice as sent so its due date starts to count."
                                : `Once it's gone, record the reminder. It's dated on the invoice and counts as contact with ${clientName(client, "the client")}.`}
                        </p>
                        {record.state.error && <p className="text-meta font-medium text-destructive" role="alert">{record.state.error}</p>}
                        <div className="flex flex-wrap justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Not yet
                            </Button>
                            <Button type="submit" disabled={record.isPending} pending={record.isPending}>
                                {record.isPending ? "Saving…" : mode === "send" ? "Mark as sent" : "Record reminder"}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={copyMessage}>
                            <CopyIcon aria-hidden />
                            Copy message
                        </Button>
                        <Button type="button" onClick={openEmailApp}>
                            <MailIcon aria-hidden />
                            Open in email app
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}
