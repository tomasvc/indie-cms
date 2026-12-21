"use client";

import { DialogExit } from "@/components/dialog-exit";
import { useState, useTransition } from "react";
import Link from "next/link";
import {
    BanIcon,
    BanknoteIcon,
    BellRingIcon,
    CheckIcon,
    ChevronLeftIcon,
    EllipsisIcon,
    LinkIcon,
    Link2OffIcon,
    PencilIcon,
    PrinterIcon,
    SendIcon,
    FilePenIcon,
    TrashIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { headerActionClass, money } from "@/components/workroom";
import { useServerAction } from "@/hooks/use-server-action";
import { disableInvoiceSharing, enableInvoiceSharing, markInvoiceSent } from "@/lib/actions/invoices";
import { amountReceived, invoiceBalance, invoiceTotal, isOverdue, invoiceRef } from "@/lib/helpers/invoices";
import { todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice } from "@/types";
import { DeleteInvoiceDialog, MarkDraftDialog, RecordPaymentDialog, VoidInvoiceDialog } from "./invoice-dialogs";
import { RecordPaymentButton } from "./record-payment-button";
import { SendInvoiceDialog } from "./send-invoice-dialog";
import { STATE_TONE_CLASS, type InvoiceState } from "./invoice-state";

const shareUrl = (token: string) => `${window.location.origin}/share/invoice/${token}`;

type Dialog = "send" | "chase" | "paid" | "draft" | "void" | "delete" | null;

/**
 * Everything that can be done to one invoice, above its document. One primary action per state:
 * Send for a draft, Record payment while it is owed (with Chase beside it once it's late), none
 * once it is settled. The rest sits behind More. Money received fixes an invoice: it can't be
 * edited, moved to draft, voided or deleted until its payments are removed.
 */
export function InvoiceActionBar({ invoice, state, justPaid, onPaid, onBack, place, openChase = false, locale = "en" }: {
    invoice: Invoice;
    state: InvoiceState;
    locale?: string;
    /** Paid from this screen a moment ago: the primary action shows "Paid" while the list catches up. */
    justPaid?: boolean;
    onPaid?: () => void;
    /** On phones the invoice is its own screen; this returns to the list. */
    onBack?: () => void;
    /** "panel" beside the list on /invoices, or "page" on the invoice's own print page. */
    place: "panel" | "page";
    /** Opens the reminder on arrival (a sent invoice only). */
    openChase?: boolean;
}) {
    const [runMarkSent, isMarkingSent] = useServerAction(markInvoiceSent);
    const [sentError, setSentError] = useState<string | null>(null);
    const [runEnableSharing] = useServerAction(enableInvoiceSharing);
    const [runDisableSharing] = useServerAction(disableInvoiceSharing);
    const [isSharing, startSharing] = useTransition();
    const [dialog, setDialog] = useState<Dialog>(openChase && invoice.status === "sent" ? "chase" : null);
    const closeDialog = (open: boolean) => !open && setDialog(null);
    const isShared = !!invoice.share_token;
    const settled = invoice.status === "paid" || invoice.status === "void";
    const hasPayments = amountReceived(invoice) > 0;
    const overdue = isOverdue(invoice, todayISO());

    function copyLink() {
        startSharing(async () => {
            const result = await runEnableSharing(invoice.id);
            if (!result.token) {
                toast(result.error ?? "Couldn't create a share link.");
                return;
            }
            try {
                await navigator.clipboard.writeText(shareUrl(result.token));
                toast("Share link copied", { description: "Anyone with the link can view this invoice." });
            } catch {
                // Clipboard can be blocked; show the link so it can be copied by hand
                toast("Copy this link", { description: shareUrl(result.token) });
            }
        });
    }

    /** For invoices sent some other way, e.g. attached to an email by hand. */
    async function markSent() {
        setSentError(null);
        const formData = new FormData();
        formData.set("id", invoice.id);
        const result = await runMarkSent({}, formData);
        if (result.error) setSentError(result.error);
        else toast(`${invoiceRef(invoice.code)} marked as sent`);
    }

    function stopSharing() {
        startSharing(async () => {
            const result = await runDisableSharing(invoice.id);
            toast(result.error ?? "Sharing stopped. The old link no longer opens this invoice.");
        });
    }

    // Full width when the bar is narrow, its natural size once the bar has room for one row
    const primaryClass = cn(headerActionClass, "w-full @2xl/bar:w-auto");
    const primary = justPaid ? (
        <span className={cn(primaryClass, "animate-settle inline-flex items-center justify-center gap-1.5 bg-wr-soft text-primary")}>
            <CheckIcon className="animate-check size-4" strokeWidth={2.5} aria-hidden />
            Paid
        </span>
    ) : invoice.status === "draft" ? (
        <Button type="button" className={primaryClass} onClick={() => setDialog("send")}>
            <SendIcon aria-hidden />
            Send invoice
        </Button>
    ) : invoice.status === "sent" ? (
        <RecordPaymentButton invoice={invoice} onPaid={onPaid} locale={locale} variant="default" className={primaryClass} />
    ) : null;
    const hasBack = !!onBack || place === "page";
    const showChase = invoice.status === "sent" && overdue && !justPaid;
    const showEdit = !settled && !hasPayments;
    const hasSecondaryOnMobile = showChase || showEdit || place === "panel";
    const backLinkClass = "inline-flex min-h-11 items-center gap-1 justify-self-start rounded-control text-body font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&_svg]:size-4";
    // The figure the invoice is opened for, up top on phones (the document puts it below the addresses)
    const open = invoice.status === "sent" && !justPaid;
    const figure = open && hasPayments
        ? { label: "Balance due", amount: invoiceBalance(invoice) }
        : { label: open ? "Total due" : invoice.status === "paid" || justPaid ? "Total paid" : "Total", amount: invoiceTotal(invoice) };

    const moreMenu = (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className={cn(headerActionClass, "flex-none! px-3")} aria-label="More actions" disabled={isSharing}>
                    <EllipsisIcon aria-hidden />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {place !== "panel" && (primary || hasSecondaryOnMobile) && (
                    <DropdownMenuItem onSelect={() => window.print()} className="@2xl/bar:hidden">
                        <PrinterIcon aria-hidden />
                        Save as PDF
                    </DropdownMenuItem>
                )}
                {invoice.status !== "void" && (
                    <DropdownMenuItem onSelect={copyLink}>
                        <LinkIcon aria-hidden />
                        {isShared ? "Copy share link" : "Create share link"}
                    </DropdownMenuItem>
                )}
                {isShared && (
                    <DropdownMenuItem onSelect={stopSharing}>
                        <Link2OffIcon aria-hidden />
                        Stop sharing
                    </DropdownMenuItem>
                )}
                {invoice.status === "draft" && (
                    <DropdownMenuItem onSelect={markSent} disabled={isMarkingSent}>
                        <CheckIcon aria-hidden />
                        Mark as sent without emailing
                    </DropdownMenuItem>
                )}
                {invoice.status === "draft" && (
                    <DropdownMenuItem onSelect={() => setDialog("paid")}>
                        <BanknoteIcon aria-hidden />
                        Record payment
                    </DropdownMenuItem>
                )}
                {invoice.status === "sent" && !overdue && (
                    <DropdownMenuItem onSelect={() => setDialog("chase")}>
                        <BellRingIcon aria-hidden />
                        Send a reminder
                    </DropdownMenuItem>
                )}
                {invoice.status === "sent" && !hasPayments && (
                    <DropdownMenuItem onSelect={() => setDialog("draft")}>
                        <FilePenIcon aria-hidden />
                        Move back to draft
                    </DropdownMenuItem>
                )}
                {(invoice.status === "draft" || invoice.status === "sent") && !hasPayments && (
                    <DropdownMenuItem onSelect={() => setDialog("void")}>
                        <BanIcon aria-hidden />
                        Void invoice
                    </DropdownMenuItem>
                )}
                {/* Only a draft was never seen by the client, so only a draft can go for good; a sent one is voided and stays on record */}
                {place === "panel" && invoice.status === "draft" && !hasPayments && (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
                            <TrashIcon aria-hidden />
                            Delete
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );

    return (
        // The bar lays itself out by its own width: one row from 42rem, the most the widest set of actions
        // needs (an overdue invoice: Record payment, Chase, Edit, View & print, More) with the state beside
        // them, so a laptop's panel keeps one row. Narrower, the state, the next step at full width, then
        // the other actions sharing a row
        <div className="@container/bar flex flex-col gap-2 print:hidden">
            <div className="grid grid-cols-2 items-center gap-2 @2xl/bar:flex">
                {onBack && (
                    <button type="button" className={cn(backLinkClass, "@split/page:hidden")} onClick={onBack}>
                        <ChevronLeftIcon aria-hidden />
                        Invoices
                    </button>
                )}
                {place === "page" && (
                    <Link href={`/invoices?invoice=${invoice.id}`} className={backLinkClass}>
                        <ChevronLeftIcon aria-hidden />
                        Invoices
                    </Link>
                )}
                {/* The state gives way first: it wraps to a second line before any action does */}
                <p className={cn(
                    "text-title leading-snug font-bold text-balance @2xl/bar:min-w-0 @2xl/bar:flex-1 @2xl/bar:text-left",
                    hasBack ? "text-right" : "col-span-2",
                    onBack && "@split/page:col-span-2 @split/page:text-left",
                    STATE_TONE_CLASS[justPaid ? "ok" : state.tone],
                )}>
                    {justPaid ? "Payment recorded" : state.text}
                </p>
                <p className="col-span-2 flex items-baseline justify-between gap-3 @2xl/bar:hidden @split/page:hidden">
                    <span className="text-body font-semibold text-muted-foreground">{figure.label}</span>
                    <span className="text-heading leading-tight font-bold tabular-nums">{money(figure.amount, invoice.currency || "USD", locale)}</span>
                </p>
                {primary && (
                    <div className="col-span-2 flex gap-2 *:flex-1 @2xl/bar:contents @2xl/bar:*:flex-none">
                        {primary}
                        {!hasSecondaryOnMobile && <span className="flex-none! @2xl/bar:hidden">{moreMenu}</span>}
                    </div>
                )}
                <div className={cn("col-span-2 flex gap-2 *:flex-1 @2xl/bar:contents @2xl/bar:*:flex-none", primary && !hasSecondaryOnMobile && "hidden @2xl/bar:contents")}>
                    {showChase && (
                        <Button type="button" variant="outline" className={headerActionClass} onClick={() => setDialog("chase")}>
                            <BellRingIcon aria-hidden />
                            Chase
                        </Button>
                    )}
                    {showEdit && (
                        <Button variant="outline" asChild className={headerActionClass}>
                            <Link href={`/invoices/${invoice.id}/edit`}><PencilIcon aria-hidden />Edit</Link>
                        </Button>
                    )}
                    {place === "panel" ? (
                        <Button variant="outline" asChild className={headerActionClass}>
                            <Link href={`/invoices/${invoice.id}`}><PrinterIcon aria-hidden />View &amp; print</Link>
                        </Button>
                    ) : (
                        <Button
                            type="button"
                            variant={primary ? "outline" : "default"}
                            className={cn(headerActionClass, (primary || hasSecondaryOnMobile) && "hidden @2xl/bar:inline-flex")}
                            onClick={() => window.print()}
                            title="Print or save as PDF"
                        >
                            <PrinterIcon aria-hidden />
                            {primary ? (
                                "Print"
                            ) : (
                                <>
                                    <span className="@2xl/bar:hidden">Save as PDF</span>
                                    <span className="hidden @2xl/bar:inline">Print or save as PDF</span>
                                </>
                            )}
                        </Button>
                    )}
                    {moreMenu}
                </div>
            </div>
            {sentError && <p className="text-meta text-destructive" role="alert">{sentError}</p>}
            {/* Kept mounted while closing, so each dialog animates out like it came in */}
            <DialogExit value={dialog}>
                {(shown, open) => {
                    const props = { invoice, open, onOpenChange: closeDialog };
                    if (shown === "send" || shown === "chase") return <SendInvoiceDialog {...props} mode={shown} locale={locale} />;
                    if (shown === "paid") return <RecordPaymentDialog {...props} locale={locale} onPaid={onPaid} />;
                    if (shown === "draft") return <MarkDraftDialog {...props} />;
                    if (shown === "void") return <VoidInvoiceDialog {...props} />;
                    if (shown === "delete") return <DeleteInvoiceDialog {...props} />;
                    return null;
                }}
            </DialogExit>
        </div>
    );
}
