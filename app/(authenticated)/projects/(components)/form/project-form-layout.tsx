"use client";

import { useTransition } from "react";
import Link from "next/link";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { FormSection, headerActionClass, PageHeader, panelClass } from "@/components/workroom";
import { cn } from "@/lib/utils";
import { Client } from "@/types";
import type { ActionState } from "@/lib/forms/action-state";
import { applyServerErrors } from "@/lib/forms/apply-server-errors";
import { projectFormSchema } from "@/lib/schemas/project";
import { SECTIONS } from "./constants";
import type { ProjectFormValues, SectionId } from "./types";
import { FormBasics } from "./form-basics";
import { FormStatusProgress } from "./form-status-progress";
import { FormFinancials } from "./form-financials";
import { FormTime } from "./form-time";
import { FormTimeline } from "./form-timeline";
import { FormClient } from "./form-client";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";

const FORM_ID = "project-form";

type ProjectFormLayoutProps = {
    defaultValues: ProjectFormValues;
    clients: Client[];
    onSubmit: (values: ProjectFormValues) => Promise<ActionState>;
    /**
     * Asked before saving, outside the save's transition so a dialog it opens can render. Resolves
     * to values to merge in, or null to go back to editing without saving.
     */
    confirm?: (values: ProjectFormValues) => Promise<Partial<ProjectFormValues> | null>;
    cancelHref: string;
    eyebrow: string;
    fallbackTitle: string;
    heading: string;
    submitLabel: string;
    pendingLabel: string;
    submitIcon: LucideIcon;
    businessCurrency: string;
    /** Your default hourly rate, shown as the fallback for a fixed-fee project's own rate. */
    businessRate?: number;
    loggedHours?: number;
    taskProgress?: { done: number; total: number } | null;
};

/**
 * The whole project on one scrolling form, in one panel: plain sections like Settings, and one save
 * bar that stays at the bottom of the screen. About a dozen fields don't need steps or a side nav.
 */
export function ProjectFormLayout({
    defaultValues,
    clients,
    onSubmit,
    confirm,
    cancelHref,
    eyebrow,
    fallbackTitle,
    heading,
    submitLabel,
    pendingLabel,
    submitIcon: SubmitIcon,
    businessCurrency,
    businessRate = 0,
    loggedHours = 0,
    taskProgress = null,
}: ProjectFormLayoutProps) {
    const [isPending, startTransition] = useTransition();

    const form = useForm<ProjectFormValues>({
        resolver: zodResolver(projectFormSchema),
        defaultValues,
    });
    const title = useWatch({ control: form.control, name: "title" });
    const { errors, isDirty } = form.formState;

    const submit = form.handleSubmit(async (values) => {
        const extra = confirm ? await confirm(values) : {};
        if (extra === null) return;
        startTransition(async () => {
            const result = await onSubmit({ ...values, ...extra });
            applyServerErrors(form.setError, result);
        });
    });

    const fields: Record<SectionId, React.ReactNode> = {
        basics: <FormBasics />,
        client: <FormClient clients={clients} />,
        financials: <FormFinancials businessCurrency={businessCurrency} businessRate={businessRate} />,
        timeline: <FormTimeline />,
        status: <FormStatusProgress taskProgress={taskProgress} />,
        time: <FormTime loggedHours={loggedHours} />,
    };

    return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 animate-fadein">
            <PageHeader
                title={heading}
                description={<><span className="sr-only">{eyebrow} </span>{title || fallbackTitle}</>}
            />

            <UnsavedChangesGuard when={isDirty && !isPending} />
            <FormProvider {...form}>
                <form id={FORM_ID} onSubmit={submit} noValidate className={cn(panelClass, "pb-0 @2xl/page:pb-0")}>
                    {SECTIONS.map((section, index) => (
                        <FormSection key={section.id} id={`section-${section.id}`} title={section.label} note={section.description} first={index === 0}>
                            {fields[section.id]}
                        </FormSection>
                    ))}

                    {/* One save bar, pinned to the bottom of the screen while the form scrolls */}
                    <div className="sticky bottom-0 -mx-[18px] flex flex-wrap items-center justify-end gap-2 rounded-b-panel border-t bg-card/95 px-[18px] py-3.5 backdrop-blur @2xl/page:-mx-[26px] @2xl/page:px-[26px]">
                        {errors.root?.server ? (
                            <FieldError className="mr-auto" errors={[errors.root.server]} />
                        ) : (
                            <p className="mr-auto text-meta font-medium text-muted-foreground" aria-live="polite">
                                {isDirty ? "Unsaved changes" : ""}
                            </p>
                        )}
                        <Button variant="outline" asChild className={headerActionClass}>
                            <Link href={cancelHref}>Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={isPending} pending={isPending} className={headerActionClass}>
                            <SubmitIcon aria-hidden />
                            {isPending ? pendingLabel : submitLabel}
                        </Button>
                    </div>
                </form>
            </FormProvider>
        </div>
    );
}
