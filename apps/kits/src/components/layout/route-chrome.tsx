"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { hasStandaloneAppChrome, isProductAppPath } from "@/lib/product-access";

export function RouteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isProductApp = isProductAppPath(pathname);
  const hideSiteHeader = hasStandaloneAppChrome(pathname);
  const isCheckout = pathname?.startsWith("/checkout");
  const isSuccess = pathname?.startsWith("/success");
  const isLogin = pathname?.startsWith("/login");

  if (isProductApp) {
    return (
      <div className="flex h-dvh flex-col overflow-hidden">
        {!hideSiteHeader && <Header />}
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
    );
  }

  if (isCheckout || isSuccess || isLogin) {
    return (
      <>
        <Header />
        <main className="flex-1">{children}</main>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
