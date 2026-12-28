import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { SignInButtons } from "@/components/sign-in-buttons";
import { pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { AuthButton, AuthButtonFallback } from "@/components/auth-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { AdminNav } from "./ui";
import { AdminPageSkeleton, AdminShellSkeleton } from "./skeleton";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "admin",
  description: "hackx admin",
  path: "/admin",
  noIndex: true,
});

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-root fixed inset-0 z-[60] flex flex-col bg-background text-foreground">
      <Suspense fallback={<AdminShellSkeleton />}>
        <AdminConsole>{children}</AdminConsole>
      </Suspense>
    </div>
  );
}

async function AdminConsole({ children }: { children: ReactNode }) {
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-24 sm:px-6">
        <div className="mx-auto w-full max-w-xl">
          <span className="inline-flex items-center rounded-full border border-primary/[0.08] bg-card/60 px-2.5 py-1.5 text-[11px] font-medium tracking-wide text-primary backdrop-blur">
            Admin
          </span>
          <h1 className="font-display mt-6 text-4xl font-medium leading-[1.05] tracking-tight text-primary sm:text-5xl">
            Sign in
          </h1>
          <p className="mt-4 max-w-md text-pretty text-base leading-relaxed text-secondary sm:text-lg">
            Use an admin account. This console is not public.
          </p>
          <div className="mt-8 max-w-sm">
            <SignInButtons redirectTo="/admin/videos" variant="admin" />
          </div>
        </div>
      </div>
    );
  }

  if (!(await isAdmin(email))) notFound();

  return (
    <>
      <header
        className="sticky top-0 z-50 h-16 shrink-0 duration-200"
        style={{ background: "hsl(var(--site-header-bg))", backdropFilter: "blur(12px)" }}
      >
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Link
            href="/admin/videos"
            aria-label="hackx admin"
            className="inline-flex shrink-0 items-baseline text-[17px] leading-none sm:text-[22px]"
          >
            <Logo withMark={false} />
            <span className="ml-2 hidden text-sm font-medium text-secondary sm:inline">admin</span>
          </Link>
          <AdminNav />
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/learn"
              className="relative isolate hidden h-9 items-center rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04] sm:inline-flex"
            >
              Courses
            </Link>
            <ThemeToggle className="size-9 text-primary/50 hover:text-primary" />
            <Suspense fallback={<AuthButtonFallback compactOnMobile />}>
              <AuthButton compactOnMobile />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 sm:py-10">
        <Suspense fallback={<AdminPageSkeleton />}>{children}</Suspense>
      </main>
    </>
  );
}
