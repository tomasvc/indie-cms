import { AuthShell, AuthHeading } from "@/components/auth-shell";
import { Metadata } from "next/dist/lib/metadata/types/metadata-interface";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Only the email-link route sends people here, so the message is about the link. The underlying
 * error is never echoed: it was written for developers, and it came from the URL.
 */
export default function Page() {
  return (
    <AuthShell>
      <div className="flex flex-col gap-8">
        <AuthHeading
          title="Something went wrong"
          description="That link didn't work. It may have expired or already been used."
        />
        <Button asChild variant="outline" className="w-full">
          <Link href="/auth/login"><ArrowLeftIcon aria-hidden />Back to sign in</Link>
        </Button>
      </div>
    </AuthShell>
  );
}

export const metadata: Metadata = {
  title: "Something went wrong",
};
