"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AuthHeading } from "@/components/auth-shell";
import { authErrorMessage } from "@/lib/auth/auth-error-message";

/** Supabase refuses a second email to the same address within a minute, so the button waits as long. */
const RESEND_WAIT_SECONDS = 60;

/**
 * Shown after an email link is sent: names the address so a typo is caught, and offers to send it
 * again. The wait starts at once, since an email has just gone out.
 */
export function CheckInbox({
  email,
  next,
  resend,
  back,
}: {
  email: string;
  /** What opening the link leads to, as a sentence. */
  next: string;
  resend: () => Promise<{ error: unknown }>;
  back: { href: string; label: string };
}) {
  const [wait, setWait] = useState(RESEND_WAIT_SECONDS);
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const handleResend = async () => {
    setStatus(null);
    setIsSending(true);
    try {
      const { error } = await resend();
      if (error) throw error;
      setStatus({ ok: true, message: "Sent again. It can take a minute to arrive." });
      setWait(RESEND_WAIT_SECONDS);
    } catch (error: unknown) {
      setStatus({ ok: false, message: authErrorMessage(error) });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <AuthHeading
        title="Check your inbox"
        description={
          <>
            We&apos;ve sent a link to <span className="font-semibold break-all text-foreground">{email}</span>. {next}
          </>
        }
      />

      <div className="flex flex-col gap-3">
        <p className="text-meta text-muted-foreground">
          Didn&apos;t get it? Check your spam folder, or send it again.
        </p>
        <Button
          type="button"
          variant="outline"
          className="w-full tabular-nums"
          disabled={isSending || wait > 0}
          onClick={handleResend}
        >
          {isSending ? "Sending…" : wait > 0 ? `Resend email in ${wait}s` : "Resend email"}
        </Button>
        <p
          role="status"
          className={status?.ok === false ? "text-body text-destructive" : "text-body text-muted-foreground"}
        >
          {status?.message}
        </p>
        <Button asChild variant="ghost" className="w-full">
          <Link href={back.href}><ArrowLeftIcon aria-hidden />{back.label}</Link>
        </Button>
      </div>
    </div>
  );
}
