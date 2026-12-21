import { Suspense } from "react";
import Link from "next/link";
import { UpdatePasswordForm } from "@/components/update-password-form";
import { AuthShell, AuthHeading } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { Metadata } from "next/dist/lib/metadata/types/metadata-interface";

/**
 * Reached from an email link through /auth/confirm, which signs the person in. Without that session
 * (an old or reused link, or the page opened directly) the form could only fail, so say why instead.
 * `?new=1` comes from a demo becoming an account: that person is choosing a password, not resetting one.
 */
async function PasswordForSession({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims || claims.is_anonymous === true) {
    return (
      <div className="flex flex-col gap-8">
        <AuthHeading
          title="This link has expired"
          description="Password links work once, in the browser they were requested from. Ask for a new one."
        />
        <Button asChild className="w-full">
          <Link href="/auth/forgot-password">Send a new link</Link>
        </Button>
      </div>
    );
  }

  const { new: isNew } = await searchParams;
  return <UpdatePasswordForm isNewAccount={isNew === "1"} />;
}

export default function Page({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  return (
    <AuthShell>
      <Suspense fallback={<UpdatePasswordForm />}>
        <PasswordForSession searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

export const metadata: Metadata = {
  title: "Set a new password",
};
