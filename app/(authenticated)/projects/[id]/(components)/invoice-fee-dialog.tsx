"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { RadioGroup } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MetaLine, money } from "@/components/workroom";
import { MILESTONE_STATE_LABEL, milestoneInvoice, milestoneState, sortMilestones } from "@/lib/helpers/milestones";
import { roundMoney, todayISO } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Invoice, Milestone, Project } from "@/types";

type Choice = `m:${string}` | "percent" | "amount" | "final";

const positive = (value: string) => {
    const n = Number(value);
    return value !== "" && Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * Bill part of a fixed fee: a milestone (its amount), a percentage of the fee, an amount, or
 * everything that's left. It opens the new invoice with the line filled in, so nothing is billed
 * until that invoice is created.
 */
export function InvoiceFeeDialog({ project, milestones, invoices, left, drafted = 0, locale, open: dialogOpen = true, onOpenChange }: {
    project: Project;
    milestones: Milestone[];
    invoices: Invoice[];
    /** Fee still to invoice, after what's been invoiced and any write-off. */
    /** What's left that no sent invoice, draft or write-off covers. */
    left: number;
    /** Fee money sitting in unsent drafts, named so the visitor knows why `left` is lower. */
    drafted?: number;
    locale: string;
    /** False while it animates closed (see DialogExit). */
    open?: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const router = useRouter();
    const ids = useId();
    const today = todayISO();
    const fee = Number(project.value) || 0;
    const currency = project.currency || "USD";
    const m = (amount: number) => money(amount, currency, locale);

    const open = sortMilestones(milestones)
        .map((milestone) => ({ milestone, state: milestoneState(milestone, milestoneInvoice(milestone.id, invoices), today) }))
        .filter(({ state }) => state !== "invoiced" && state !== "paid");
    // Lead with a milestone that's been reached and can be billed, then the next one with an amount
    const suggested =
        open.find(({ milestone, state }) => state === "reached" && Number(milestone.amount) > 0) ??
        open.find(({ milestone }) => Number(milestone.amount) > 0);
    const [choice, setChoice] = useState<Choice>(suggested ? `m:${suggested.milestone.id}` : open.length === 0 && left > 0 ? "final" : "percent");
    const [percent, setPercent] = useState("");
    const [amount, setAmount] = useState("");

    const chosen = choice.startsWith("m:") ? open.find(({ milestone }) => `m:${milestone.id}` === choice)?.milestone ?? null : null;
    const needsAmount = choice === "amount" || (!!chosen && !(Number(chosen.amount) > 0));
    const billed =
        chosen && Number(chosen.amount) > 0
            ? Number(chosen.amount)
            : choice === "percent"
              ? positive(percent) && Number(percent) <= 100 ? roundMoney((fee * Number(percent)) / 100) : null
              : choice === "final"
                ? left
                : positive(amount);
    const over = billed !== null && billed > left + 0.005;

    function next() {
        const params = new URLSearchParams({ project: project.id });
        if (chosen) params.set("milestone", chosen.id);
        if (choice === "percent") params.set("percent", String(Number(percent)));
        if (choice === "final") params.set("final", "1");
        if (needsAmount && billed) params.set("amount", String(billed));
        router.push(`/invoices/new?${params.toString()}`);
    }

    return (
        <Dialog open={dialogOpen} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Invoice part of the fee</DialogTitle>
                    <DialogDescription>
                        {fee > 0 ? `${m(left)} of the ${m(fee)} fee is left to invoice.${drafted > 0 ? ` Another ${m(drafted)} is in a draft.` : ""}` : "This project has no fee set, so bill an amount."}
                    </DialogDescription>
                </DialogHeader>
                <RadioGroup.Root
                    aria-label="What to invoice"
                    value={choice}
                    onValueChange={(value) => setChoice(value as Choice)}
                    className="my-4 grid gap-1"
                >
                    {open.map(({ milestone, state }) => (
                        <Option key={milestone.id} value={`m:${milestone.id}`} checked={choice === `m:${milestone.id}`} id={`${ids}-${milestone.id}`}
                            title={milestone.title}
                            detail={<MetaLine><span>{Number(milestone.amount) > 0 ? m(Number(milestone.amount)) : "No amount set"}</span><span>{MILESTONE_STATE_LABEL[state]}</span></MetaLine>}
                        />
                    ))}
                    {fee > 0 && (
                        <Option value="percent" checked={choice === "percent"} id={`${ids}-percent`} title="A percentage of the fee" detail={`Of ${m(fee)}`} />
                    )}
                    <Option value="amount" checked={choice === "amount"} id={`${ids}-amount`} title="An amount" detail="Any part of the fee, such as a deposit" />
                    {left > 0 && fee > 0 && (
                        <Option value="final" checked={choice === "final"} id={`${ids}-final`} title="Everything that's left" detail={`${m(left)}, for the final invoice`} />
                    )}
                </RadioGroup.Root>

                {(choice === "percent" || needsAmount) && (
                    <div className="grid gap-1.5">
                        <label htmlFor={`${ids}-input`} className="text-body font-semibold">
                            {choice === "percent" ? "Percentage" : chosen ? `Amount for ${chosen.title}` : "Amount"}
                        </label>
                        <div className="relative max-w-56">
                            {choice !== "percent" && (
                                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-body font-semibold text-muted-foreground" aria-hidden>{currency}</span>
                            )}
                            <Input
                                id={`${ids}-input`}
                                type="number"
                                inputMode="decimal"
                                min={0}
                                max={choice === "percent" ? 100 : undefined}
                                step="any"
                                value={choice === "percent" ? percent : amount}
                                onChange={(event) => (choice === "percent" ? setPercent(event.target.value) : setAmount(event.target.value))}
                                aria-describedby={`${ids}-note`}
                                className={cn("tabular-nums", choice === "percent" ? "pr-9" : "pl-14")}
                                autoFocus
                            />
                            {choice === "percent" && (
                                <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-body font-semibold text-muted-foreground" aria-hidden>%</span>
                            )}
                        </div>
                    </div>
                )}
                <p id={`${ids}-note`} className="mt-1 min-h-6 text-body font-medium text-muted-foreground" aria-live="polite">
                    {billed === null
                        ? choice === "percent" ? "Enter a percentage up to 100." : "Enter the amount to bill."
                        : over
                          ? `That's ${m(roundMoney(billed - left))} more than is left. If the fee has grown, update it on the project first.`
                          : left - billed < 0.005
                            ? `Bills ${m(billed)}, all that's left.`
                            : `Bills ${m(billed)}. ${m(roundMoney(left - billed))} stays to invoice.`}
                </p>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button type="button" onClick={next} disabled={billed === null}>Continue to invoice</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function Option({ value, checked, id, title, detail }: { value: string; checked: boolean; id: string; title: string; detail: React.ReactNode }) {
    return (
        <label
            htmlFor={id}
            className={cn(
                "flex cursor-pointer items-center gap-3 rounded-row px-3 py-2.5 transition-colors hover:bg-muted/60",
                checked && "bg-wr-soft hover:bg-wr-soft"
            )}
        >
            <RadioGroup.Item
                id={id}
                value={value}
                className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-muted-foreground/60 data-[state=checked]:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
                <RadioGroup.Indicator className="size-2.5 rounded-full bg-primary" />
            </RadioGroup.Item>
            <span className="min-w-0">
                <span className="block truncate text-body font-bold">{title}</span>
                <span className="block text-meta font-medium text-muted-foreground tabular-nums">{detail}</span>
            </span>
        </label>
    );
}
