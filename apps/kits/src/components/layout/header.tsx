"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { ArrowRight, LogOut } from "lucide-react";
import { LogoLink } from "@/components/ui/logo";
import { AccountMenu } from "@/components/ui/account-menu";
import { CatalogLink } from "@/components/ui/catalog-link";
import {
  DEFAULT_SIGN_IN_CALLBACK,
  getProductAppPath,
  getProductCheckoutPath,
  isProductAppPath,
} from "@/lib/product-access";
import { LaunchBanner } from "@/components/launch-banner";
import { LAUNCH_PRODUCT } from "@/lib/launch";
import type { ProductPricing } from "@/lib/launch";
import { PRODUCTS } from "@/lib/constants";
import { APP_SHELL, SHELL } from "@/lib/layout";

type HeaderCta = {
  href: string;
  label: string;
  price?: string;
};

function HeaderAuthSkeleton() {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2" aria-hidden>
      <div className="h-8 w-8 animate-pulse rounded-full bg-surface" />
      <div className="h-9 w-9 animate-pulse rounded-[10px] bg-surface sm:w-[5.5rem]" />
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const isProductApp = isProductAppPath(pathname);
  const hideCatalog = pathname === "/products" || isProductApp;
  const { data: session, status } = useSession();
  const [cta, setCta] = useState<HeaderCta>({
    href: "/products",
    label: "Browse kits",
  });
  const [ownedSlugs, setOwnedSlugs] = useState<string[]>([]);

  useEffect(() => {
    if (isProductApp) return;

    fetch(`/api/pricing?product=${LAUNCH_PRODUCT}`)
      .then((r) => r.json())
      .then((data: ProductPricing) => {
        if (data.isLaunch) {
          const product = PRODUCTS[LAUNCH_PRODUCT];
          setCta({
            href: getProductCheckoutPath(LAUNCH_PRODUCT),
            label: `Get ${product.name}`,
            price: data.displayPrice,
          });
        } else {
          setCta({ href: "/products", label: "Browse kits" });
        }
      })
      .catch(() => setCta({ href: "/products", label: "Browse kits" }));
  }, [isProductApp]);

  useEffect(() => {
    if (status !== "authenticated") {
      setOwnedSlugs([]);
      return;
    }

    fetch("/api/products/owned")
      .then((r) => r.json())
      .then((data) => {
        setOwnedSlugs(Array.isArray(data.slugs) ? data.slugs : []);
      })
      .catch(() => setOwnedSlugs([]));
  }, [status, session?.user?.email]);

  const ownsLaunchProduct = ownedSlugs.includes(LAUNCH_PRODUCT);
  const showGuestCta =
    !isProductApp && !ownsLaunchProduct && status === "unauthenticated";
  const logoHref = isProductApp
    ? pathname?.startsWith("/resume-builder")
      ? getProductAppPath("resume-builder")
      : getProductAppPath("builder-os-v1")
    : "/";

  return (
    <>
      {!isProductApp && <LaunchBanner />}
      <header className="glass-header sticky top-0 z-50 shrink-0 print:hidden">
        <div
          className={`flex h-14 items-center justify-between gap-3 ${
            isProductApp ? APP_SHELL : SHELL
          }`}
        >
          <LogoLink href={logoHref} />
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {!hideCatalog && <CatalogLink />}
            {status === "loading" ? (
              <HeaderAuthSkeleton />
            ) : status === "authenticated" && session?.user?.email ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <AccountMenu
                  email={session.user.email}
                  name={session.user.name}
                  image={session.user.image}
                />
                <button
                  type="button"
                  onClick={() => void signOut({ callbackUrl: "/" })}
                  className="header-cta cursor-pointer"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4 text-muted" strokeWidth={2} />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <>
                <Link
                  href={`/login?callbackUrl=${encodeURIComponent(DEFAULT_SIGN_IN_CALLBACK)}`}
                  className="header-cta hidden sm:inline-flex"
                >
                  Sign in
                </Link>
                {!isProductApp && showGuestCta && (
                  <Link
                    href={cta.href}
                    className="btn-primary btn-md shrink-0 rounded-xl px-3.5 sm:px-5"
                  >
                    <span className="hidden sm:inline">{cta.label}</span>
                    <span className="sm:hidden">{cta.price ? "Buy" : "Kits"}</span>
                    {cta.price && (
                      <span className="hidden sm:inline rounded-md bg-white/20 px-1.5 py-0.5 text-[11px] font-semibold">
                        {cta.price}
                      </span>
                    )}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
