"use client";

import { useEffect, useState } from "react";
import { AuthButtonFallback, AuthMenu, type AuthUser } from "@/components/auth-menu";
import { loadMe, subscribeMe, type Me } from "@/components/me";

export function AuthButton({ compactOnMobile = false }: { compactOnMobile?: boolean }) {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let cancelled = false;

    function pull(force = false) {
      loadMe(force)
        .then((data) => {
          if (!cancelled) setMe(data);
        })
        .catch(() => {
          if (!cancelled) setMe({ email: null, admin: false });
        });
    }

    pull();
    const unsubscribe = subscribeMe(() => {
      pull();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  if (!me) return <AuthButtonFallback compactOnMobile={compactOnMobile} />;
  const user: AuthUser | null = me.email
    ? { email: me.email, name: me.name, image: me.image }
    : null;
  return <AuthMenu user={user} admin={me.admin} compactOnMobile={compactOnMobile} />;
}

export { AuthButtonFallback };
