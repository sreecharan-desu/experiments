"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  FlaskConical,
  GraduationCap,
  Home,
  LogOut,
  MessageSquare,
  Puzzle,
  Shield,
  Swords,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { cn } from "../lib/cn";
import { BrandMark } from "./BrandMark";
import { UserAvatar } from "./UserAvatar";
import { viewerPhotoURL } from "../lib/displayName";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/DropdownMenu";

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/play", label: "Play", icon: Swords },
  { href: "/learn", label: "Learn", icon: GraduationCap },
  { href: "/puzzles", label: "Puzzles", icon: Puzzle },
  { href: "/teams", label: "Teams", icon: Users },
] as const;

const DESKTOP_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/play", label: "Play", icon: Swords },
  { href: "/puzzles", label: "Puzzles", icon: Puzzle },
  { href: "/learn", label: "Learn", icon: GraduationCap },
  { href: "/lab", label: "Training Lab", icon: FlaskConical },
  { href: "/teams", label: "Teams", icon: Users },
] as const;

export function isActivePath(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  // `/admin` must not stay active on `/admin/feedback`
  if (href === "/admin") return pathname === "/admin";
  return pathname.startsWith(href);
}

export default function Navbar() {
  const { user, profile, loading, logout, emailVerified, demoMode} = useAuth();
  const pathname = usePathname();
  const isAdmin = profile?.role === "admin";
  const links = [
    ...DESKTOP_NAV,
    ...(isAdmin
      ? [
          { href: "/admin", label: "Players", icon: Shield },
          { href: "/admin/feedback", label: "Inbox", icon: MessageSquare },
        ]
      : []),
  ];

  return (
    <nav
      className="fixed inset-x-0 top-0 z-50 h-[var(--nav-h)] border-b border-ink/10 bg-surface/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm"
      aria-label="Main"
    >
      <div className="flex h-16 w-full items-center pl-1.5 pr-2 sm:pl-2 sm:pr-3 lg:pl-2.5 lg:pr-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <BrandMark />
          <ul className="hidden items-center gap-1 sm:flex">
            {links.map(({ href, label, icon: Icon }) => {
              const active = isActivePath(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-1.5 rounded-control px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150 md:px-3",
                      active
                        ? "bg-brand-tint text-brand"
                        : "text-muted hover:bg-canvas-soft hover:text-ink",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="hidden md:inline">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="ml-auto flex h-full shrink-0 items-center gap-2" aria-busy={loading || undefined}>
          {loading && !user ? (
            <div className="flex items-center gap-2 px-2 py-1.5" aria-hidden>
              <span className="h-9 w-9 rounded-full bg-ink/10" />
              <span className="hidden h-3.5 w-24 rounded-control bg-ink/10 md:block" />
            </div>
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="flex items-center gap-2 rounded-control px-2 py-1.5 transition-colors duration-150 hover:bg-canvas-soft data-[state=open]:bg-canvas-soft"
                aria-label="Account menu"
              >
                <UserAvatar
                  name={profile?.username ?? user.displayName ?? user.email ?? "Account"}
                  photoURL={viewerPhotoURL(user, profile)}
                  size="sm"
                  className="h-9 w-9 text-[12px]"
                />
                <span className="hidden max-w-[9rem] truncate text-sm font-medium text-ink md:block">
                  {profile?.username ?? user.displayName ?? user.email?.split("@")[0] ?? "Account"}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                side="bottom"
                sideOffset={8}
              >
                <DropdownMenuLabel className="max-w-[min(18rem,calc(100vw-2rem))] truncate">
                  Signed in as {profile?.username ?? user.displayName ?? user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {!loading && emailVerified && !profile ? (
                  <DropdownMenuItem asChild>
                    <Link href="/">
                      <UserIcon className="h-4 w-4" aria-hidden />
                      Finish profile setup
                    </Link>
                  </DropdownMenuItem>
                ) : profile ? (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href={profile.username ? `/${profile.username}` : "/profile"}>
                        <UserIcon className="h-4 w-4" aria-hidden />
                        Public profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/profile">
                        <UserIcon className="h-4 w-4" aria-hidden />
                        Account and stats
                      </Link>
                    </DropdownMenuItem>
                    {(profile.role === "coach" || profile.role === "admin") ? (
                      <DropdownMenuItem asChild>
                        <Link href="/coach">
                          <Users className="h-4 w-4" aria-hidden />
                          Teams and tournaments
                        </Link>
                      </DropdownMenuItem>
                    ) : null}
                    {profile.role === "admin" ? (
                      <>
                        <DropdownMenuItem asChild>
                          <Link href="/admin">
                            <Shield className="h-4 w-4" aria-hidden />
                            Player directory
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href="/admin/feedback">
                            <MessageSquare className="h-4 w-4" aria-hidden />
                            Feedback inbox
                          </Link>
                        </DropdownMenuItem>
                      </>
                    ) : null}
                  </>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onSelect={() => void logout()}>
                  <LogOut className="h-4 w-4" aria-hidden />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : demoMode ? (
            <span className="rounded-md border border-brand/20 bg-brand-tint px-3 py-1.5 text-[11px] font-medium tracking-wide text-brand">
              Demo · no login
            </span>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/login"
                className="hidden h-10 items-center rounded-control px-3 text-[13px] font-medium text-ink hover:bg-canvas-soft sm:inline-flex"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-10 items-center gap-1.5 rounded-control bg-brand px-3.5 text-[13px] font-medium text-brand-ink hover:bg-brand-hover sm:px-4"
              >
                Get started
                <ArrowRight className="hidden h-3.5 w-3.5 min-[400px]:inline" aria-hidden />
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

export function MobileTabBar() {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  if (!user) return null;
  const isAdmin = profile?.role === "admin";
  const tabs = [
    ...NAV_ITEMS,
    ...(isAdmin ? [{ href: "/admin", label: "Players", icon: Shield }] : []),
  ];

  return (
    <nav
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 grid border-t border-ink/10 bg-canvas/95 pb-[env(safe-area-inset-bottom,0px)] shadow-hard-lg backdrop-blur-md lg:hidden",
        isAdmin ? "grid-cols-6" : "grid-cols-5",
      )}
      aria-label="Primary"
    >
      {tabs.map(({ href, label, icon: Icon }) => {
        const active = isActivePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors duration-150",
              active ? "text-ink" : "text-muted",
            )}
          >
            <span
              className={cn(
                "flex h-8 w-12 items-center justify-center rounded-control transition-colors",
                active && "bg-brand",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
