import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form"
import { FieldGroup, Field, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils"
import { XIcon } from "lucide-react"
import { RadioGroup } from "radix-ui"
import { PROJECT_COLORS } from "./constants"
import type { ProjectFormValues } from "./types"

const splitTags = (tags: string) => tags.split(",").map((t) => t.trim()).filter((t) => t !== "");

export const FormBasics = () => {
    const { register, setValue, control, formState: { errors } } = useFormContext<ProjectFormValues>();
    const [color, tags] = useWatch({ control, name: ["color", "tags"] });
    const isCustom = !!color && !PROJECT_COLORS.some((swatch) => swatch.value === color.toLowerCase());
    const [customOpen, setCustomOpen] = useState(false);
    const showCustom = customOpen || isCustom;

    return (
        <div className="max-w-2xl space-y-6">
            <FieldGroup>
                <Field data-invalid={!!errors.title}>
                    <FieldLabel htmlFor="project-title">Title</FieldLabel>
                    <Input
                        id="project-title"
                        {...register("title")}
                        aria-invalid={!!errors.title}
                        placeholder="e.g. Brand refresh"
                    />
                    <FieldError errors={[errors.title]} />
                </Field>
                <Field data-invalid={!!errors.description}>
                    <FieldLabel htmlFor="project-description">What&apos;s included</FieldLabel>
                    <FieldDescription>
                        Optional. What the work covers: deliverables, rounds, what&apos;s handed over. It leads the project&apos;s Overview as its scope.
                    </FieldDescription>
                    <Textarea
                        id="project-description"
                        {...register("description")}
                        aria-invalid={!!errors.description}
                        placeholder="e.g. Brand identity: logo, palette, type, and a guidelines PDF. Two rounds of revisions."
                        className="min-h-[80px]"
                    />
                    <FieldError errors={[errors.description]} />
                </Field>
                <Field data-invalid={!!errors.outOfScope}>
                    <FieldLabel htmlFor="project-out-of-scope">Not included</FieldLabel>
                    <FieldDescription>Optional. What the fee doesn&apos;t cover, so an extra request can be checked against it.</FieldDescription>
                    <Textarea
                        id="project-out-of-scope"
                        {...register("outOfScope")}
                        aria-invalid={!!errors.outOfScope}
                        placeholder="e.g. Copywriting, photography, website build"
                        className="min-h-[80px]"
                    />
                    <FieldError errors={[errors.outOfScope]} />
                </Field>
                <Field data-invalid={!!errors.category}>
                    <FieldLabel htmlFor="project-category">Category</FieldLabel>
                    <Input
                        id="project-category"
                        {...register("category")}
                        aria-invalid={!!errors.category}
                        placeholder="e.g. Web Design"
                    />
                    <FieldError errors={[errors.category]} />
                </Field>
                <Field data-invalid={!!errors.color}>
                    <FieldLabel id="project-color-label">Colour</FieldLabel>
                    <div className="flex flex-wrap items-center gap-2">
                        {/* A real radio group: Tab reaches the chosen swatch, arrows move between them */}
                        <RadioGroup.Root
                            aria-labelledby="project-color-label"
                            value={isCustom ? "" : color?.toLowerCase() ?? ""}
                            onValueChange={(value) => setValue("color", value, { shouldDirty: true, shouldValidate: true })}
                            orientation="horizontal"
                            loop
                            className="flex flex-wrap gap-2"
                        >
                            {PROJECT_COLORS.map((swatch) => (
                                <RadioGroup.Item
                                    key={swatch.value}
                                    value={swatch.value}
                                    aria-label={swatch.name}
                                    title={swatch.name}
                                    className="project-mark size-9 rounded-control ring-offset-2 ring-offset-card transition-shadow duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:ring-2 data-[state=checked]:ring-foreground"
                                    style={{ "--mark": swatch.value } as React.CSSProperties}
                                />
                            ))}
                        </RadioGroup.Root>
                        <button
                            type="button"
                            onClick={() => setCustomOpen((open) => !open)}
                            aria-expanded={showCustom}
                            aria-controls="project-color"
                            className={cn(
                                "inline-flex h-9 items-center gap-2 rounded-control px-2.5 text-body font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                                isCustom && "text-foreground"
                            )}
                        >
                            {isCustom && <span className="project-mark size-5 rounded-chip" style={{ "--mark": color } as React.CSSProperties} aria-hidden />}
                            Custom
                        </button>
                    </div>
                    {showCustom && (
                        <Input
                            id="project-color"
                            {...register("color")}
                            aria-label="Custom colour, as a hex value"
                            aria-invalid={!!errors.color}
                            placeholder="#2f6b55"
                            className="w-32 tabular-nums"
                        />
                    )}
                    <FieldError errors={[errors.color]} />
                </Field>
                <Field data-invalid={!!errors.tags}>
                    <FieldLabel htmlFor="project-tags">Tags</FieldLabel>
                    <FieldDescription>Separate tags with commas.</FieldDescription>
                    <Input
                        id="project-tags"
                        {...register("tags")}
                        aria-invalid={!!errors.tags}
                        placeholder="Animation, Branding, Web Design"
                    />
                    <FieldError errors={[errors.tags]} />
                    {tags && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {splitTags(tags).map((t) => (
                                <span
                                    key={t}
                                    className="inline-flex items-center gap-1 rounded-chip border bg-card py-0.5 pr-1 pl-2.5 text-meta font-medium"
                                >
                                    {t}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setValue("tags", splitTags(tags).filter((x) => x !== t).join(", "), { shouldDirty: true })
                                        }
                                        className="grid size-6 place-items-center rounded-mark text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                        aria-label={`Remove tag ${t}`}
                                    >
                                        <XIcon className="size-3.5" aria-hidden />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </Field>
            </FieldGroup>
        </div>
    )
}
