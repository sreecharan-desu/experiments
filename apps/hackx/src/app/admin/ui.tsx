"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminSegment, adminSegmentTab } from "./fields";

export const ADMIN_LINKS = [
  { href: "/admin/videos", label: "Recordings" },
  { href: "/admin/syllabus", label: "Syllabus" },
  { href: "/admin/pricing", label: "Pricing" },
  { href: "/admin/referrals", label: "Referrals" },
  { href: "/admin/refunds", label: "Refunds" },
  { href: "/admin/admins", label: "Admins" },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="min-w-0 flex-1 overflow-x-auto">
      <div className={`${adminSegment} mx-auto`}>
        {ADMIN_LINKS.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <Link key={link.href} href={link.href} className={adminSegmentTab(active)}>
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
