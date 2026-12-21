import { Suspense } from "react";
import { SignUpForm } from "@/components/sign-up-form";
import { AuthShell, AuthFooterLink } from "@/components/auth-shell";
import { createClient } from "@/lib/supabase/server";
import { Metadata } from "next/dist/lib/metadata/types/metadata-interface";

/** A visitor in a demo workspace keeps it: the form turns the demo into their account. */
async function SignUpForSession() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return <SignUpForm keepDemo={data?.claims?.is_anonymous === true} />;
}

export default function Page() {
  return (
    <AuthShell
      footer={<>Already have an account? <AuthFooterLink href="/auth/login">Sign in</AuthFooterLink></>}
    >
      <Suspense fallback={<SignUpForm />}>
        <SignUpForSession />
      </Suspense>
    </AuthShell>
  );
}

export const metadata: Metadata = {
  title: "Create your account",
};
