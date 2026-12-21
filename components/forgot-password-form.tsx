"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/ui/field";
import { errorsFor, toFieldErrors, type FieldErrors } from "@/lib/forms/action-state";
import { forgotPasswordSchema } from "@/lib/schemas/auth";
import { AuthHeading } from "@/components/auth-shell";
import { authErrorMessage } from "@/lib/auth/auth-error-message";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { useState } from "react";

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    setFieldErrors(parsed.success ? {} : toFieldErrors(parsed.error));
    if (!parsed.success) return;

    const supabase = createClient();
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        // The link has to pass through /auth/confirm, which turns it into a session
        redirectTo: `${window.location.origin}/auth/confirm?next=/auth/update-password`,
      });
      if (error) throw error;
      setSuccess(true);
    } catch (error: unknown) {
      setError(authErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className={cn("flex flex-col gap-8", className)} {...props}>
        <AuthHeading
          title="Check your email"
          description="If an account exists for that address, a password reset link is on its way."
        />
        <Button asChild variant="outline" className="w-full">
          <Link href="/auth/login"><ArrowLeftIcon aria-hidden />Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      <AuthHeading
        title="Reset your password"
        description="We'll email you a link to set a new one."
      />

      <form onSubmit={handleForgotPassword} noValidate className="flex flex-col gap-5">
        <div className="grid gap-1.5">
          <Label
            htmlFor="email"
            className="text-body font-medium"
            
          >
            Email address
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!fieldErrors.email}
          />
          <FieldError errors={errorsFor(fieldErrors, "email")} />
        </div>

        {error && (
          <p className="text-body text-destructive" >
            {error}
          </p>
        )}

        <Button
          type="submit"
          className="w-full"
          disabled={isLoading}
          
        >
          {isLoading ? "Sending…" : "Send reset email"}
        </Button>
      </form>
    </div>
  );
}
