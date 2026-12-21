import Link from "next/link";
import { AuthMarketingPanel } from "@/components/auth-marketing-panel";
import { LogoMark } from "@/components/workroom";
import { cn } from "@/lib/utils";

/**
 * Sign-in pages wear the Workroom scope, so the paper, type, inputs and buttons are the ones the
 * app uses after signing in. The slab on the left is the dashboard statement, with the contour map in it.
 */
export function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="workroom @container/page flex min-h-svh gap-4 bg-background p-3 lg:p-4">
      <AuthMarketingPanel />
      <div className="flex min-w-0 flex-1 flex-col px-3 py-5 sm:px-6 lg:px-12">
        <header className="lg:hidden">
          <Link href="/" className="inline-flex items-center gap-3 rounded-control focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <LogoMark />
            <span className="text-lead font-bold tracking-[-0.01em]">Workroom</span>
          </Link>
        </header>

        {children}
      </div>
    </div>
  );
}

export function AuthShell({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <>
      <main className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-sm">{children}</div>
      </main>

      {footer && (
        <footer className="text-center text-body font-medium text-muted-foreground">
          <p>{footer}</p>
        </footer>
      )}
    </>
  );
}

/** Left-aligned, like every page title in the app. The description is optional and should carry a fact. */
export function AuthHeading({
  title,
  description,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      <h1 className="text-page leading-[1.15] font-bold tracking-[-0.02em]">{title}</h1>
      {description && <p className="text-title leading-relaxed font-medium text-muted-foreground">{description}</p>}
    </div>
  );
}

export function AuthFooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-primary underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}
