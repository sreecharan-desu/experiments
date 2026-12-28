"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { clearMe } from "@/components/me";
import { signOutNow } from "@/lib/auth-actions";
import { dismissDetailsOnFocusLeave, useDismissDetails } from "@/components/dismiss-details";
import { SignInButtons } from "@/components/sign-in-buttons";
import { NAV_LINKS } from "@/lib/nav";
import { SIGNED_IN_HOME } from "@/lib/paths";

export type AuthUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

function currentPath(pathname: string, search: string) {
  const next = search ? `${pathname}?${search}` : pathname;
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function displayName(user: AuthUser) {
  const raw = (user.name ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s+_+/g, "_")
    .replace(/_+\s+/g, "_");
  return raw || user.email?.split("@")[0] || "you";
}

export function AuthMenu({
  user,
  admin = false,
  compactOnMobile = false,
}: {
  user: AuthUser | null;
  admin?: boolean;
  compactOnMobile?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const path = currentPath(pathname, searchParams.toString());
  const redirectTo =
    pathname === "/" || NAV_LINKS.some((link) => pathname === link.href || pathname.startsWith(`${link.href}/`))
      ? SIGNED_IN_HOME
      : path;

  useEffect(() => {
    if (user?.email) {
      sessionStorage.setItem("hx-auth", "1");
      return;
    }
    if (sessionStorage.getItem("hx-auth-out") === "1") {
      sessionStorage.removeItem("hx-auth-out");
      sessionStorage.removeItem("hx-auth");
      return;
    }
    if (sessionStorage.getItem("hx-auth") === "1") {
      sessionStorage.removeItem("hx-auth");
      document.cookie = "hx-session-kicked=1; Max-Age=60; Path=/; SameSite=Lax";
      window.dispatchEvent(new Event("hx-kicked"));
    }
  }, [user]);

  if (user?.email) {
    const name = displayName(user);
    const initial = name.slice(0, 1).toUpperCase();
    return (
      <AuthDetails pathname={pathname}>
        <summary
          aria-label="Account"
          className="flex size-9 cursor-pointer list-none items-center justify-center rounded-full text-sm font-medium text-primary transition-colors duration-150 hover:bg-primary/[0.04] marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 [&::-webkit-details-marker]:hidden"
        >
          {user.image ? (
            <img
              src={user.image}
              alt=""
              referrerPolicy="no-referrer"
              className="size-7 rounded-full object-cover"
            />
          ) : (
            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-[11px] font-medium text-background">
              {initial}
            </span>
          )}
        </summary>
        <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-[15.5rem] overflow-hidden rounded-2xl border border-primary/[0.1] bg-card py-1.5 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.35)]">
          <div className="flex items-center gap-2.5 px-3 py-2.5">
            {user.image ? (
              <img
                src={user.image}
                alt=""
                referrerPolicy="no-referrer"
                className="size-8 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-background">
                {initial}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium leading-5 text-primary">{name}</p>
              <p className="truncate text-xs leading-4 text-secondary">{user.email}</p>
            </div>
          </div>
          <div className="mx-2 my-1 h-px bg-primary/[0.08]" />
          <Link
            href="/learn"
            className="mx-1 flex h-9 items-center rounded-lg px-2.5 text-sm text-primary hover:bg-primary/[0.04] lg:hidden"
          >
            Library
          </Link>
          {admin ? (
            <Link
              href="/admin/videos"
              className="mx-1 flex h-9 items-center rounded-lg px-2.5 text-sm text-primary hover:bg-primary/[0.04]"
            >
              admin/videos
            </Link>
          ) : null}
          <form
            action={signOutNow}
            onSubmit={() => {
              sessionStorage.setItem("hx-auth-out", "1");
              clearMe();
            }}
          >
            <button
              type="submit"
              className="mx-1 flex h-9 w-[calc(100%-0.5rem)] items-center rounded-lg px-2.5 text-left text-sm text-secondary hover:bg-primary/[0.04] hover:text-primary"
            >
              Sign out
            </button>
          </form>
        </div>
      </AuthDetails>
    );
  }

  return (
    <div className={compactOnMobile ? "hidden lg:block" : undefined}>
      <SignInButtons redirectTo={redirectTo} variant="header" />
    </div>
  );
}

export function AuthButtonFallback({ compactOnMobile = false }: { compactOnMobile?: boolean }) {
  return <span className={`inline-flex h-9 ${compactOnMobile ? "w-9 lg:w-[11.5rem]" : "w-[11.5rem]"}`} aria-hidden />;
}

function AuthDetails({ pathname, children }: { pathname: string; children: ReactNode }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  useDismissDetails(detailsRef, pathname);
  return (
    <details ref={detailsRef} className="relative" onBlur={dismissDetailsOnFocusLeave}>
      {children}
    </details>
  );
}
