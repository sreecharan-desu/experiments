"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  ArrowLeft,
  UserRound,
  ShieldCheck,
  CreditCard,
  Mail,
  Check,
  ArrowUpRight,
  LogOut,
  Loader2,
} from "lucide-react";
import { SHELL } from "@/lib/layout";
import { SITE_NAME } from "@/lib/constants";
import { UserAvatar } from "@/components/ui/user-avatar";

type AccountData = {
  profile: {
    name: string | null;
    email: string;
    image: string | null;
    memberSince: string | null;
  };
  authMethods: { email: boolean; google: boolean; github: boolean };
  purchases: {
    paymentId: string;
    productSlug: string;
    productName: string;
    displayPrice: string;
    date: string;
    accessUrl: string;
  }[];
};

type TabId = "profile" | "security" | "billing";

const TABS: { id: TabId; label: string; icon: typeof UserRound }[] = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "billing", label: "Billing", icon: CreditCard },
];

function formatDate(value: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function GoogleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.24 1.4-1.66 4.1-5.4 4.1-3.25 0-5.9-2.69-5.9-6s2.65-6 5.9-6c1.85 0 3.09.79 3.8 1.47l2.6-2.5C16.7 1.9 14.6 1 12 1 6.9 1 2.8 5.1 2.8 10.2S6.9 19.4 12 19.4c5.27 0 8.76-3.7 8.76-8.92 0-.6-.07-1.06-.15-1.52H12z"
      />
    </svg>
  );
}

function GithubGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.97.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 2.87-.39c.97 0 1.95.13 2.87.39 2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.07.78 2.16v3.2c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5z" />
    </svg>
  );
}

export function AccountClient() {
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>("profile");

  useEffect(() => {
    fetch("/api/account")
      .then((r) => r.json())
      .then((d) => setData(d.error ? null : d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const handle = useMemo(() => {
    if (!data) return "";
    return data.profile.name?.trim() || data.profile.email.split("@")[0];
  }, [data]);

  const isPro = (data?.purchases.length ?? 0) > 0;

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-paper text-muted">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-4 bg-paper">
        <p className="text-muted">Couldn&apos;t load your account.</p>
        <Link href="/login?callbackUrl=/account" className="btn-primary btn-md rounded-xl">
          Sign in again
        </Link>
      </div>
    );
  }

  return (
    <section className="min-h-[calc(100vh-3.5rem)] bg-paper">
      <div className={`${SHELL} py-8 sm:py-10`}>
        <Link
          href="/"
          className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
          Back
        </Link>

        <div className="mt-6 grid gap-8 md:grid-cols-[240px_1fr] lg:gap-14">
          {/* SIDEBAR */}
          <aside className="md:sticky md:top-20 md:self-start">
            <div className="flex items-center gap-3">
              <div className="relative">
                <UserAvatar
                  name={data?.profile.name}
                  email={data?.profile.email}
                  image={data?.profile.image}
                  size="md"
                />
                {isPro && (
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-paper bg-ink">
                    <Check className="h-2 w-2 text-paper" strokeWidth={3} />
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {handle}
                </p>
                <p className="text-[12px] text-muted">
                  {isPro ? "Member" : "Free"}
                </p>
              </div>
            </div>

            <nav className="mt-6 space-y-0.5">
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-surface text-ink"
                        : "text-muted hover:bg-surface/60 hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                    {t.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => void signOut({ callbackUrl: "/" })}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-surface/60 hover:text-ink"
              >
                <LogOut className="h-4 w-4" strokeWidth={2} />
                Sign out
              </button>
            </nav>
          </aside>

          {/* CONTENT */}
          <div className="max-w-2xl">
            {tab === "profile" && (
              <ProfileTab data={data} handle={handle} isPro={isPro} />
            )}
            {tab === "security" && <SecurityTab data={data} />}
            {tab === "billing" && <BillingTab data={data} />}
          </div>
        </div>
      </div>
    </section>
  );

  function ProfileTab({
    data,
    handle,
    isPro,
  }: {
    data: AccountData;
    handle: string;
    isPro: boolean;
  }) {
    return (
      <>
        <h1 className="text-[26px] font-semibold tracking-tight text-ink">
          Hey, {handle}
        </h1>
        <p className="mt-1 text-[14px] text-muted">
          Manage how you appear on {SITE_NAME}.
        </p>

        <div className="mt-8 divide-y divide-line">
          <Row title="Email" desc="Used to sign in and recover your account.">
            <div className="flex items-center gap-2 text-[14px] text-ink">
              <Mail className="h-4 w-4 text-muted" strokeWidth={2} />
              {data.profile.email}
              {data.authMethods.email && (
                <Check className="h-4 w-4 text-emerald-500" strokeWidth={2.5} />
              )}
            </div>
          </Row>

          {data.profile.name && (
            <Row title="Name" desc="Your display name.">
              <span className="text-[14px] text-ink">{data.profile.name}</span>
            </Row>
          )}

          <Row title="Member since" desc={`When you joined ${SITE_NAME}.`}>
            <div className="flex items-center gap-3">
              <span className="text-[14px] text-ink">
                {formatDate(data.profile.memberSince)}
              </span>
              {isPro && (
                <span className="rounded-md bg-ink px-2 py-0.5 text-[11px] font-semibold text-paper">
                  Member
                </span>
              )}
            </div>
          </Row>
        </div>
      </>
    );
  }
}

function Row({
  title,
  desc,
  children,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-5">
      <div className="min-w-0">
        <p className="text-[14px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[12.5px] text-muted">{desc}</p>
        <div className="mt-2.5">{children}</div>
      </div>
    </div>
  );
}

function SecurityTab({ data }: { data: AccountData }) {
  const methods = [
    {
      key: "email",
      label: "Email magic link",
      desc: "Passwordless sign-in to your inbox.",
      icon: <Mail className="h-5 w-5 text-ink" strokeWidth={2} />,
      connected: data.authMethods.email,
    },
    {
      key: "google",
      label: "Google",
      desc: "Sign in with your Google account.",
      icon: <GoogleGlyph className="h-5 w-5" />,
      connected: data.authMethods.google,
    },
    {
      key: "github",
      label: "GitHub",
      desc: "Sign in with your GitHub account.",
      icon: <GithubGlyph className="h-5 w-5 text-ink" />,
      connected: data.authMethods.github,
    },
  ].filter((m) => m.connected);

  return (
    <>
      <h1 className="text-[26px] font-semibold tracking-tight text-ink">
        Security &amp; connections
      </h1>
      <p className="mt-1 text-[14px] text-muted">
        {methods.length > 1
          ? "The methods you use to sign in to your account."
          : "The method you use to sign in to your account."}
      </p>

      <div className="mt-8 divide-y divide-line">
        {methods.map((m) => (
          <ConnectionRow
            key={m.key}
            label={m.label}
            desc={m.desc}
            icon={m.icon}
          />
        ))}
      </div>
    </>
  );
}

function ConnectionRow({
  label,
  desc,
  icon,
}: {
  label: string;
  desc: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface">
          {icon}
        </div>
        <div>
          <p className="text-[14px] font-semibold text-ink">{label}</p>
          <p className="text-[12.5px] text-muted">{desc}</p>
        </div>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-600">
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        Connected
      </span>
    </div>
  );
}

function BillingTab({ data }: { data: AccountData }) {
  return (
    <>
      <h1 className="text-[26px] font-semibold tracking-tight text-ink">
        Billing &amp; purchases
      </h1>
      <p className="mt-1 text-[14px] text-muted">
        Everything you&apos;ve unlocked, tied to your email.
      </p>

      {data.purchases.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line-strong bg-surface/50 px-6 py-10 text-center">
          <p className="text-[14px] font-medium text-ink">No purchases yet</p>
          <p className="mt-1 text-[13px] text-muted">
            Browse the catalog to get started.
          </p>
          <Link
            href="/products"
            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-[13px] font-semibold text-paper transition-colors hover:bg-ink-soft"
          >
            Explore products
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 divide-y divide-line">
          {data.purchases.map((p) => (
            <div
              key={p.paymentId}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-ink">
                  {p.productName}
                </p>
                <p className="mt-0.5 text-[12.5px] text-muted">
                  {formatDate(p.date)} · {p.displayPrice}
                </p>
              </div>
              <Link
                href={p.accessUrl}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-paper px-3 py-1.5 text-[12.5px] font-semibold text-ink transition-colors hover:bg-surface"
              >
                Open
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
