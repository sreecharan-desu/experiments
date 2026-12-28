"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";

type AccountMenuProps = {
  email: string;
  name?: string | null;
  image?: string | null;
};

export function AccountMenu({ email, name, image }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        className="cursor-pointer rounded-full transition-transform hover:scale-105"
      >
        <UserAvatar name={name} email={email} image={image} size="sm" />
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-50 w-56 overflow-hidden rounded-xl border border-line bg-paper shadow-[var(--shadow-pop)]">
          <div className="border-b border-line px-3.5 py-3">
            <p className="text-[11px] font-medium text-muted-2">Signed in as</p>
            <p className="truncate text-[13px] font-semibold text-ink">{email}</p>
          </div>
          <div className="p-1.5">
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-surface"
            >
              <UserRound className="h-4 w-4 text-muted" strokeWidth={2} />
              Account
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
