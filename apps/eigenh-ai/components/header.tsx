"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { agents } from "@/lib/site";
import { cn } from "@/lib/cn";
import { ChevronDownIcon, SplitCta, StatusPill } from "@/components/pills";
import { LoginModal } from "@/components/login-modal";
import { Logo } from "@/components/logo";

const platformMore = [
  { href: "/agents", title: "Patient Journey OS", dek: "The five agents" },
  { href: "/specialties/dental", title: "Dental", dek: "Live specialty" },
  { href: "/schedule", title: "Integrations", dek: "PMS and calendar sync" },
  { href: "/analytics", title: "Analytics", dek: "Front-desk visibility" },
  { href: "/company/trust", title: "Security & Compliance", dek: "HIPAA and BAA" },
];

const specialties = [
  {
    href: "/specialties/dental",
    title: "Dental practices",
    dek: "Recall, new patients, and emergencies — covered",
    body: "Booked under your provider and operatory rules, then written into Open Dental, Dentrix, Eaglesoft, and Curve Dental via NexHealth.",
  },
  {
    href: "/specialties",
    title: "All specialties",
    dek: "One specialty live today — and the roadmap behind it",
    body: "The dental workflows and PMS integrations that are live, plus which specialties are still planned.",
  },
];

const resources = [
  {
    href: "/features",
    title: "Platform features",
    dek: "What EigenH AI handles, capability by capability",
    body: "Schedules and communications live today, forms planned — each mapped to the agent that delivers it.",
  },
  {
    href: "/blog",
    title: "Blog",
    dek: "Practical notes for healthcare operators",
    body: "Patient-access playbooks, product updates, and clear guidance on front-desk AI.",
  },
  {
    href: "/tools",
    title: "Tools",
    dek: "Put your own numbers to the problem",
    body: "Estimate missed-call and follow-up opportunity with editable assumptions and visible methodology.",
  },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [login, setLogin] = useState(false);

  useEffect(() => {
    setOpen(null);
    setMobile(false);
  }, [pathname]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-background"
      >
        Skip to content
      </a>
      <header
        className="group fixed inset-x-0 top-0 z-50 h-16 duration-200"
        style={{
          background: "var(--site-header-bg)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="EigenH AI home" className="flex items-center gap-2.5">
            <Logo />
            <span className="text-sm font-medium text-primary">EigenH</span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            <Mega
              label="Platform"
              open={open === "platform"}
              onOpen={() => setOpen("platform")}
              onClose={() => setOpen(null)}
            >
              <div className="grid min-w-[640px] grid-cols-[1.4fr_0.8fr] gap-6 p-4">
                <div className="space-y-1">
                  {agents.map((agent) => (
                    <Link
                      key={agent.slug}
                      href={agent.href}
                      className="text-primary group flex items-start gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/[0.04]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {agent.name}
                          {agent.status === "planned" ? <StatusPill status="coming" /> : null}
                        </div>
                        <p className="mt-0.5 font-normal text-secondary">{agent.tagline}</p>
                        <p className="mt-0.5 text-xs font-normal text-secondary/80">{agent.dek}</p>
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="border-l border-primary/5 pl-4">
                  {platformMore.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="text-primary group flex h-9 items-center justify-between rounded-md px-2 text-sm font-medium transition-colors hover:bg-primary/[0.04]"
                    >
                      <span>{item.title}</span>
                      <span className="text-xs font-normal text-secondary">{item.dek}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </Mega>
            <Mega
              label="Specialties"
              open={open === "specialties"}
              onOpen={() => setOpen("specialties")}
              onClose={() => setOpen(null)}
            >
              <div className="min-w-[420px] space-y-1 p-3">
                {specialties.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-md px-3 py-2.5 hover:bg-primary/[0.04]"
                  >
                    <p className="text-sm font-medium text-primary">{item.title}</p>
                    <p className="text-sm text-secondary">{item.dek}</p>
                    <p className="mt-1 text-xs text-secondary/80">{item.body}</p>
                  </Link>
                ))}
              </div>
            </Mega>
            <NavLink href="/pricing" active={pathname.startsWith("/pricing")}>
              Pricing
            </NavLink>
            <Mega
              label="Resources"
              open={open === "resources"}
              onOpen={() => setOpen("resources")}
              onClose={() => setOpen(null)}
            >
              <div className="min-w-[380px] space-y-1 p-3">
                {resources.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-md px-3 py-2.5 hover:bg-primary/[0.04]"
                  >
                    <p className="text-sm font-medium text-primary">{item.title}</p>
                    <p className="text-sm text-secondary">{item.dek}</p>
                    <p className="mt-1 text-xs text-secondary/80">{item.body}</p>
                  </Link>
                ))}
                <Link
                  href="/contact"
                  className="text-primary flex h-9 items-center rounded-md px-3 text-sm font-medium hover:bg-primary/[0.04]"
                >
                  Contact
                </Link>
              </div>
            </Mega>
            <NavLink href="/contact" active={pathname.startsWith("/contact")}>
              Contact
            </NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLogin(true)}
              className="hidden h-9 rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04] lg:inline-flex lg:items-center"
            >
              Login
            </button>
            <div className="hidden lg:block">
              <SplitCta href="/book-demo" label="Book a Demo" />
            </div>
            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-md text-primary lg:hidden"
              aria-label="Open menu"
              onClick={() => setMobile((v) => !v)}
            >
              <span className="text-lg">{mobile ? "×" : "☰"}</span>
            </button>
          </div>
        </div>

        {mobile ? (
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-primary/10 bg-background px-4 py-4 lg:hidden">
            <p className="text-xs font-medium uppercase tracking-wider text-secondary">Platform</p>
            <div className="mt-2 space-y-1">
              {agents.map((a) => (
                <Link key={a.slug} href={a.href} className="block py-2 text-sm text-primary">
                  {a.name}
                </Link>
              ))}
            </div>
            <div className="mt-4 grid gap-2 text-sm">
              <Link href="/specialties">Specialties</Link>
              <Link href="/pricing">Pricing</Link>
              <Link href="/features">Features</Link>
              <Link href="/blog">Blog</Link>
              <Link href="/tools">Tools</Link>
              <Link href="/contact">Contact</Link>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setLogin(true)}
                className="h-9 rounded-full px-4 text-sm font-medium shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)]"
              >
                Login
              </button>
              <Link href="/book-demo" className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-sm font-medium text-background">
                Book a Demo
              </Link>
            </div>
          </div>
        ) : null}
      </header>
      <LoginModal open={login} onClose={() => setLogin(false)} />
    </>
  );
}

function NavLink({
  href,
  children,
  active,
}: {
  href: string;
  children: React.ReactNode;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-1 px-3 py-1.5 text-sm font-medium transition-colors duration-150",
        active ? "text-primary" : "text-primary/50 hover:text-primary",
      )}
    >
      {children}
    </Link>
  );
}

function Mega({
  label,
  open,
  onOpen,
  onClose,
  children,
}: {
  label: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative" onMouseEnter={onOpen} onMouseLeave={onClose}>
      <button
        type="button"
        aria-expanded={open}
        className={cn(
          "flex items-center gap-1 px-3 py-1.5 text-sm font-medium transition-colors duration-150",
          open ? "text-primary" : "text-primary/50 hover:text-primary",
        )}
        onClick={() => (open ? onClose() : onOpen())}
      >
        {label}
        <ChevronDownIcon
          className={cn("transition-transform duration-150", open && "rotate-180")}
        />
      </button>
      {open ? (
        <div className="absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 rounded-xl bg-card shadow-xl shadow-black/10 ring-1 ring-primary/10">
          {children}
        </div>
      ) : null}
    </div>
  );
}
