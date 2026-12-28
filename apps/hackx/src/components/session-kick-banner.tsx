"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

function takeKickCookie() {
  const cookies = document.cookie.split("; ").filter(Boolean);
  const hit = cookies.some((part) => part === "hx-session-kicked=1");
  if (hit) document.cookie = "hx-session-kicked=; Max-Age=0; Path=/";
  return hit;
}

export function SessionKickBanner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const reveal = () => {
      setShow(true);
      window.setTimeout(() => setShow(false), 5000);
    };

    if (searchParams.get("session") === "device") {
      reveal();
      const next = new URLSearchParams(searchParams.toString());
      next.delete("session");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    } else if (takeKickCookie()) {
      reveal();
    }

    const onKick = () => reveal();
    window.addEventListener("hx-kicked", onKick);
    return () => window.removeEventListener("hx-kicked", onKick);
  }, [pathname, router, searchParams]);

  if (!show) return null;

  return (
    <p className="pointer-events-none fixed inset-x-0 top-16 z-40 px-4 py-2 text-center text-sm text-primary">
      Signed in on another device
    </p>
  );
}
