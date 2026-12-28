"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { MessageSquare, KeyRound, Sun, Moon, LogOut } from "lucide-react";

function dockBtn(active = false) {
  return [
    "relative inline-flex items-center justify-center p-2.5 rounded-full",
    "transition-[transform,color,background-color] duration-300 ease-out",
    "hover:-translate-y-0.5",
    active
      ? "text-[var(--text)] bg-[color-mix(in_srgb,var(--text-dim)_16%,transparent)]"
      : "text-[var(--text-faint)] hover:text-[var(--text)]",
  ].join(" ");
}

export function SiteDock() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // The dock is only for the authed app; hide it on the landing + login screens.
  if (pathname === "/" || pathname === "/login") return null;

  const isChat = pathname.startsWith("/chat");
  const isKeys = pathname.startsWith("/keys");

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="fixed z-50 pointer-events-none bottom-5 left-1/2 -translate-x-1/2 lg:bottom-auto lg:top-1/2 lg:left-6 lg:-translate-x-0 lg:-translate-y-1/2">
      <div
        className="pointer-events-auto flex flex-row lg:flex-col items-center gap-1 px-2 py-1.5 lg:px-1.5 lg:py-2 rounded-full border backdrop-blur-md"
        style={{
          background: "color-mix(in srgb, var(--bg-elev) 80%, transparent)",
          borderColor: "var(--border)",
          boxShadow: "0 8px 30px -12px rgba(0,0,0,0.25)",
        }}
      >
        <Link href="/chat" className={dockBtn(isChat)} aria-label="Chat">
          <MessageSquare className="w-[18px] h-[18px]" strokeWidth={1.6} />
        </Link>
        <Link href="/keys" className={dockBtn(isKeys)} aria-label="API keys">
          <KeyRound className="w-[18px] h-[18px]" strokeWidth={1.6} />
        </Link>

        <div
          className="w-px h-4 lg:w-4 lg:h-px mx-1 lg:mx-0 lg:my-1"
          style={{ background: "var(--border)" }}
        />

        <button
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className={dockBtn()}
          aria-label="Toggle theme"
        >
          {mounted && resolvedTheme === "dark" ? (
            <Sun className="w-[18px] h-[18px]" strokeWidth={1.6} />
          ) : (
            <Moon className="w-[18px] h-[18px]" strokeWidth={1.6} />
          )}
        </button>
        <button onClick={logout} className={dockBtn()} aria-label="Log out">
          <LogOut className="w-[18px] h-[18px]" strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}
