"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/ui/field";
import { errorsFor, toFieldErrors, type FieldErrors } from "@/lib/forms/action-state";
import { keepDemoSchema, signUpSchema } from "@/lib/schemas/auth";
import { AuthHeading } from "@/components/auth-shell";
import { CheckInbox } from "@/components/check-inbox";
import { authErrorMessage } from "@/lib/auth/auth-error-message";
import { Eye, EyeOff, CirclePlay } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const EXISTING_ACCOUNT_CODES = new Set(["user_already_exists", "email_exists"]);

/** Where each email link leads, through /auth/confirm, which turns the link into a session. */
const signUpRedirect = () => `${window.location.origin}/auth/confirm?next=/dashboard`;
const keepDemoRedirect = () =>
  `${window.location.origin}/auth/confirm?next=${encodeURIComponent("/auth/update-password?new=1")}`;

/**
 * Creates an account. In a demo workspace (`keepDemo`) it turns the demo into the account instead,
 * so the work in it stays. Supabase adds a password to a demo only after the email is confirmed,
 * so that form asks for name and email, and the email link leads to choosing a password.
 */
export function SignUpForm({
  className,
  keepDemo = false,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & { keepDemo?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [repeatPassword, setRepeatPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [existingAccount, setExistingAccount] = useState(false);
  /** The address a confirmation link went to, once it has been sent. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPending, setTransition] = useTransition();
  const router = useRouter();

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const fail = (error: unknown) => {
    const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
    if (typeof code === "string" && EXISTING_ACCOUNT_CODES.has(code)) setExistingAccount(true);
    else setError(authErrorMessage(error));
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExistingAccount(false);
    const parsed = signUpSchema.safeParse({ fullName, email, password, confirmPassword: repeatPassword });
    setFieldErrors(parsed.success ? {} : toFieldErrors(parsed.error));
    if (!parsed.success) return;

    const supabase = createClient();
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.fullName,
            username: parsed.data.email,
          },
          emailRedirectTo: signUpRedirect(),
        },
      });
      if (error) throw error;
      // With email confirmation on, Supabase answers a taken email with a stand-in user that has
      // no identities, and sends no email. Without this check the person waits for nothing.
      if (data.user && data.user.identities?.length === 0) {
        setExistingAccount(true);
        return;
      }
      setSentTo(parsed.data.email);
    } catch (error: unknown) {
      fail(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeepDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setExistingAccount(false);
    const parsed = keepDemoSchema.safeParse({ fullName, email });
    setFieldErrors(parsed.success ? {} : toFieldErrors(parsed.error));
    if (!parsed.success) return;

    const supabase = createClient();
    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.updateUser(
        { email: parsed.data.email, data: { full_name: parsed.data.fullName } },
        { emailRedirectTo: keepDemoRedirect() },
      );
      if (error) throw error;
      // The demo was seeded with a stand-in name; invoices should carry the real one
      await supabase.from("profiles").update({ full_name: parsed.data.fullName }).eq("id", data.user.id);
      setSentTo(parsed.data.email);
    } catch (error: unknown) {
      fail(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (sentTo) {
    const resend = () =>
      createClient().auth.resend(
        keepDemo
          ? { type: "email_change", email: sentTo, options: { emailRedirectTo: keepDemoRedirect() } }
          : { type: "signup", email: sentTo, options: { emailRedirectTo: signUpRedirect() } },
      );
    return (
      <div className={className} {...props}>
        {keepDemo ? (
          <CheckInbox
            email={sentTo}
            next="Open it to confirm your email and choose a password. Confirm it before the demo expires, or the workspace is deleted with it."
            resend={resend}
            back={{ href: "/dashboard", label: "Back to the workspace" }}
          />
        ) : (
          <CheckInbox
            email={sentTo}
            next="Open it to activate your account, then sign in."
            resend={resend}
            back={{ href: "/auth/login", label: "Back to sign in" }}
          />
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-8", className)} {...props}>
      {keepDemo ? (
        <AuthHeading
          title="Keep this workspace"
          description="Add your name and email. We'll send a link to confirm it, then you choose a password."
        />
      ) : (
        <AuthHeading
          title="Create your account"
          description="Projects, hours and invoices for freelancers, in one app."
        />
      )}

      <form onSubmit={keepDemo ? handleKeepDemo : handleSignUp} noValidate className="flex flex-col gap-5">
        <div className="grid gap-2">
          <Label htmlFor="full-name">
            Full name
          </Label>
          <Input
            id="full-name"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            aria-invalid={!!fieldErrors.fullName}
          />
          <FieldError errors={errorsFor(fieldErrors, "fullName")} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!fieldErrors.email || existingAccount}
          />
          <FieldError errors={errorsFor(fieldErrors, "email")} />
        </div>
        {!keepDemo && (
          <>
            <div className="grid gap-2">
              <Label htmlFor="password">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!fieldErrors.password}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <FieldError errors={errorsFor(fieldErrors, "password")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="repeat-password">
                Confirm password
              </Label>
              <Input
                id="repeat-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
                aria-invalid={!!fieldErrors.confirmPassword}
              />
              <FieldError errors={errorsFor(fieldErrors, "confirmPassword")} />
            </div>
          </>
        )}

        {existingAccount && (
          <p className="text-body text-destructive" role="alert">
            There&apos;s already an account with this email.{" "}
            <Link href="/auth/login" className="font-medium underline underline-offset-4">Sign in</Link>
            {" "}or{" "}
            <Link href="/auth/forgot-password" className="font-medium underline underline-offset-4">reset your password</Link>.
          </p>
        )}
        {error && <p className="text-body text-destructive" role="alert">{error}</p>}

        <div className="mt-2 flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isLoading}>
            {keepDemo
              ? (isLoading ? "Sending link…" : "Send confirmation link")
              : (isLoading ? "Creating account…" : "Sign up free")}
          </Button>
          {!keepDemo && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isLoading || isPending}
              onClick={() => setTransition(() => router.push("/auth/demo"))}
            >
              {isPending ? "Starting demo…" : (
                <>
                  <CirclePlay className="text-primary" />
                  Try the demo
                </>
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
