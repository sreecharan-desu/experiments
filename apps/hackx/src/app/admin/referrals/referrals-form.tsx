"use client";

import { useState } from "react";
import { formatINR } from "@/lib/format";
import type {
  CreditEntry,
  ReferralCode,
  ReferralConversion,
  ReferralSettings,
  ReferralStats,
  ReferralTab,
} from "@/lib/referrals";
import {
  adminCard,
  adminGhostBtn,
  adminInput,
  adminLabel,
  adminList,
  adminPrimaryBtn,
  adminSearch,
  adminSegment,
  adminSegmentTab,
  adminStatusChip,
} from "../fields";
import { AdminNotice } from "../notice";

type Tab = ReferralTab;

const TABS: { id: Tab; label: string }[] = [
  { id: "program", label: "Program" },
  { id: "codes", label: "Codes" },
  { id: "conversions", label: "Conversions" },
  { id: "wallet", label: "Wallet" },
];

function formatWhen(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function ReferralsAdmin({
  initialSettings,
  initialStats,
  initialCodes,
  initialConversions,
  codeQuery,
  conversionQuery,
  initialTab,
  initialWallet,
}: {
  initialSettings: ReferralSettings;
  initialStats: ReferralStats;
  initialCodes: ReferralCode[];
  initialConversions: ReferralConversion[];
  codeQuery: string;
  conversionQuery: string;
  initialTab: Tab;
  initialWallet: { email: string; balance: number; entries: CreditEntry[] } | null;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [settings, setSettings] = useState(initialSettings);
  const [stats, setStats] = useState(initialStats);
  const [codes, setCodes] = useState(initialCodes);
  const [conversions, setConversions] = useState(initialConversions);
  const [wallet, setWallet] = useState(initialWallet);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newNote, setNewNote] = useState("");
  const [walletEmail, setWalletEmail] = useState(initialWallet?.email ?? "");
  const [adjust, setAdjust] = useState("0");
  const [adjustNote, setAdjustNote] = useState("");

  async function parse<T extends Record<string, unknown>>(response: Response) {
    const data = (await response.json()) as T & { error?: string };
    if (!response.ok) throw new Error(data.error || "Could not save.");
    return data;
  }

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault();
    setBusy("settings");
    setError("");
    setStatus("");
    try {
      const data = await parse<{ settings: ReferralSettings; stats: ReferralStats }>(
        await fetch("/api/admin/referrals", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            enabled: settings.enabled,
            refereeEnabled: settings.refereeEnabled,
            referrerEnabled: settings.referrerEnabled,
            creditSpendEnabled: settings.creditSpendEnabled,
            refereeKind: settings.refereeKind,
            refereeValue: settings.refereeValue,
            referrerKind: settings.referrerKind,
            referrerValue: settings.referrerValue,
            stackWithCoupon: settings.stackWithCoupon,
            cookieDays: settings.cookieDays,
            maxUsesPerCode: settings.maxUsesPerCode,
            maxCreditInr: settings.maxCreditInr,
            firstPurchaseOnly: settings.firstPurchaseOnly,
            minPaidInr: settings.minPaidInr,
            allowSelf: settings.allowSelf,
          }),
        }),
      );
      setSettings(data.settings);
      setStats(data.stats);
      setStatus("Referral settings are live. Open checkouts will refresh.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy("");
    }
  }

  async function addCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy("add-code");
    setError("");
    setStatus("");
    try {
      const data = await parse<{ codes: ReferralCode[] }>(
        await fetch("/api/admin/referrals/codes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: newEmail, code: newCode || undefined, note: newNote }),
        }),
      );
      setCodes(data.codes);
      setNewEmail("");
      setNewCode("");
      setNewNote("");
      setStatus("Referral code created.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create code.");
    } finally {
      setBusy("");
    }
  }

  async function patchCode(body: Record<string, unknown>, ok: string) {
    setBusy(String(body.code ?? "code"));
    setError("");
    setStatus("");
    try {
      const data = await parse<{ codes: ReferralCode[] }>(
        await fetch("/api/admin/referrals/codes", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      setCodes(data.codes);
      setStatus(ok);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update code.");
    } finally {
      setBusy("");
    }
  }

  async function reverse(id: string) {
    if (!window.confirm("Reverse this conversion and claw back referrer credit?")) return;
    setBusy(id);
    setError("");
    setStatus("");
    try {
      const data = await parse<{ conversions: ReferralConversion[]; stats?: ReferralStats }>(
        await fetch("/api/admin/referrals/conversions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id }),
        }),
      );
      setConversions(data.conversions);
      if (data.stats) setStats(data.stats);
      setStatus("Conversion reversed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reverse.");
    } finally {
      setBusy("");
    }
  }

  async function loadWallet(event: React.FormEvent) {
    event.preventDefault();
    setBusy("wallet");
    setError("");
    setStatus("");
    try {
      const data = await parse<{ email: string; balance: number; entries: CreditEntry[] }>(
        await fetch(`/api/admin/referrals/credits?email=${encodeURIComponent(walletEmail)}`),
      );
      setWallet({ email: data.email, balance: data.balance, entries: data.entries });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load wallet.");
    } finally {
      setBusy("");
    }
  }

  async function applyAdjust(event: React.FormEvent) {
    event.preventDefault();
    setBusy("adjust");
    setError("");
    setStatus("");
    try {
      const data = await parse<{ email: string; balance: number; entries: CreditEntry[] }>(
        await fetch("/api/admin/referrals/credits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: walletEmail || wallet?.email,
            amountInr: Number(adjust),
            note: adjustNote,
          }),
        }),
      );
      setWallet({ email: data.email, balance: data.balance, entries: data.entries });
      setAdjust("0");
      setAdjustNote("");
      setStatus("Wallet updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not adjust wallet.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-6">
      <AdminNotice error={error} status={status} />

      <div className="grid gap-3 sm:grid-cols-5">
        {[
          ["Paid referrals", String(stats.conversions)],
          ["Issued", formatINR(stats.creditsIssued)],
          ["Spent", formatINR(stats.creditsSpent)],
          ["Outstanding", formatINR(stats.outstanding)],
          ["Reserved", formatINR(stats.reserved)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-primary/[0.06] bg-card px-4 py-4">
            <p className="text-[13px] text-secondary">{label}</p>
            <p className="font-display mt-1.5 text-xl tracking-tight text-primary">{value}</p>
          </div>
        ))}
      </div>

      <div className={adminSegment}>
        {TABS.map((item) => (
          <button key={item.id} type="button" className={adminSegmentTab(tab === item.id)} onClick={() => setTab(item.id)}>
            {item.label}
          </button>
        ))}
      </div>

      {tab === "program" ? (
        <form onSubmit={(event) => void saveSettings(event)} className={adminCard}>
          <div className="grid gap-3 text-sm text-primary sm:grid-cols-2">
            {(
              [
                ["enabled", "Program on"],
                ["refereeEnabled", "Referee discount"],
                ["referrerEnabled", "Referrer credit"],
                ["creditSpendEnabled", "Spend credit at checkout"],
                ["stackWithCoupon", "Stack with coupons"],
                ["firstPurchaseOnly", "First purchase only"],
                ["allowSelf", "Allow self-referral"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(event) => setSettings((prev) => ({ ...prev, [key]: event.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className={adminLabel}>
              Referee reward
              <span className="mt-1.5 flex gap-2">
                <select
                  value={settings.refereeKind}
                  onChange={(event) =>
                    setSettings((prev) => ({ ...prev, refereeKind: event.target.value as "percent" | "flat" }))
                  }
                  className={adminInput}
                >
                  <option value="percent">Percent</option>
                  <option value="flat">Flat ₹</option>
                </select>
                <input
                  inputMode="numeric"
                  value={settings.refereeValue}
                  onChange={(event) => setSettings((prev) => ({ ...prev, refereeValue: Number(event.target.value) || 0 }))}
                  className={adminInput}
                />
              </span>
            </label>
            <label className={adminLabel}>
              Referrer reward
              <span className="mt-1.5 flex gap-2">
                <select
                  value={settings.referrerKind}
                  onChange={(event) =>
                    setSettings((prev) => ({ ...prev, referrerKind: event.target.value as "percent" | "flat" }))
                  }
                  className={adminInput}
                >
                  <option value="percent">Percent of paid</option>
                  <option value="flat">Flat ₹</option>
                </select>
                <input
                  inputMode="numeric"
                  value={settings.referrerValue}
                  onChange={(event) => setSettings((prev) => ({ ...prev, referrerValue: Number(event.target.value) || 0 }))}
                  className={adminInput}
                />
              </span>
            </label>
            <label className={adminLabel}>
              Cookie days
              <input
                inputMode="numeric"
                value={settings.cookieDays}
                onChange={(event) => setSettings((prev) => ({ ...prev, cookieDays: Number(event.target.value) || 1 }))}
                className={adminInput}
              />
            </label>
            <label className={adminLabel}>
              Min paid ₹ to earn
              <input
                inputMode="numeric"
                value={settings.minPaidInr}
                onChange={(event) => setSettings((prev) => ({ ...prev, minPaidInr: Number(event.target.value) || 0 }))}
                className={adminInput}
              />
            </label>
            <label className={adminLabel}>
              Max uses per code
              <input
                inputMode="numeric"
                value={settings.maxUsesPerCode ?? ""}
                placeholder="Unlimited"
                onChange={(event) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxUsesPerCode: event.target.value === "" ? null : Number(event.target.value) || null,
                  }))
                }
                className={adminInput}
              />
            </label>
            <label className={adminLabel}>
              Max wallet ₹
              <input
                inputMode="numeric"
                value={settings.maxCreditInr ?? ""}
                placeholder="Unlimited"
                onChange={(event) =>
                  setSettings((prev) => ({
                    ...prev,
                    maxCreditInr: event.target.value === "" ? null : Number(event.target.value) || null,
                  }))
                }
                className={adminInput}
              />
            </label>
          </div>
          <button type="submit" disabled={Boolean(busy)} className={`mt-5 ${adminPrimaryBtn}`}>
            {busy === "settings" ? "Saving…" : "Save settings"}
          </button>
        </form>
      ) : null}

      {tab === "codes" ? (
        <div className="space-y-4">
          <form onSubmit={(event) => void addCode(event)} className={adminCard}>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className={adminLabel}>
                Email
                <input
                  type="email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  required
                  className={adminInput}
                />
              </label>
              <label className={adminLabel}>
                Code (optional)
                <input
                  value={newCode}
                  onChange={(event) => setNewCode(event.target.value.toUpperCase())}
                  placeholder="Auto"
                  className={`${adminInput} font-mono`}
                />
              </label>
              <label className={adminLabel}>
                Note
                <input value={newNote} onChange={(event) => setNewNote(event.target.value)} className={adminInput} />
              </label>
            </div>
            <button type="submit" disabled={Boolean(busy)} className={`mt-4 ${adminPrimaryBtn}`}>
              {busy === "add-code" ? "Creating…" : "Create code"}
            </button>
          </form>
          <form className="flex gap-2">
            <input type="hidden" name="tab" value="codes" />
            <input type="hidden" name="cq" value={conversionQuery} />
            <input type="search" name="q" defaultValue={codeQuery} placeholder="Search codes" className={adminSearch} />
            <button type="submit" className={adminPrimaryBtn}>
              Search
            </button>
          </form>
          <ul className={adminList}>
            {codes.length === 0 ? (
              <li className="px-5 py-8 text-sm text-secondary">No codes yet.</li>
            ) : (
              codes.map((code) => (
                <li
                  key={code.code}
                  className="flex flex-col gap-3 px-4 py-4 transition-colors duration-300 hover:bg-primary/[0.02] sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono text-sm text-primary">{code.code}</p>
                      <span className={adminStatusChip}>{code.active ? "On" : "Frozen"}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-secondary">
                      {code.email}
                      {code.note ? ` · ${code.note}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 sm:justify-end">
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() =>
                        void patchCode(
                          { code: code.code, active: !code.active },
                          code.active ? "Code frozen." : "Code turned on.",
                        )
                      }
                      className={adminGhostBtn}
                    >
                      {code.active ? "Freeze" : "Unfreeze"}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => void patchCode({ code: code.code, regenerate: true }, "New code issued.")}
                      className={adminGhostBtn}
                    >
                      Regenerate
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}

      {tab === "conversions" ? (
        <div className="space-y-4">
          <form className="flex gap-2">
            <input type="hidden" name="tab" value="conversions" />
            <input type="hidden" name="q" value={codeQuery} />
            <input
              type="search"
              name="cq"
              defaultValue={conversionQuery}
              placeholder="Search conversions"
              className={adminSearch}
            />
            <button type="submit" className={adminPrimaryBtn}>
              Search
            </button>
          </form>
          <ul className={adminList}>
            {conversions.length === 0 ? (
              <li className="px-5 py-8 text-sm text-secondary">No conversions yet.</li>
            ) : (
              conversions.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 px-4 py-4 transition-colors duration-300 hover:bg-primary/[0.02] sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-primary">{item.refereeEmail}</p>
                      <span className={adminStatusChip}>{item.status === "credited" ? "Credited" : "Reversed"}</span>
                    </div>
                    <p className="mt-1 text-[13px] text-secondary">
                      {formatWhen(item.createdAt)} · {item.referrerEmail} · {item.code} · {formatINR(item.paidInr)}
                      {item.referrerCreditInr > 0 ? ` · +${formatINR(item.referrerCreditInr)}` : ""}
                    </p>
                  </div>
                  {item.status === "credited" ? (
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => void reverse(item.id)}
                      className={adminGhostBtn}
                    >
                      Reverse
                    </button>
                  ) : null}
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}

      {tab === "wallet" ? (
        <div className="space-y-4">
          <form onSubmit={(event) => void loadWallet(event)} className="flex gap-2">
            <input
              type="search"
              value={walletEmail}
              onChange={(event) => setWalletEmail(event.target.value)}
              placeholder="Wallet email"
              className={adminSearch}
            />
            <button type="submit" disabled={Boolean(busy)} className={adminPrimaryBtn}>
              {busy === "wallet" ? "Loading…" : "Look up"}
            </button>
          </form>
          {wallet ? (
            <div className={adminCard}>
              <p className="text-sm font-medium text-primary">
                {wallet.email}
                <span className="ml-2 font-normal text-secondary">{formatINR(wallet.balance)} balance</span>
              </p>
              <form onSubmit={(event) => void applyAdjust(event)} className="mt-4 grid gap-3 sm:grid-cols-[8rem_1fr_auto]">
                <label className={adminLabel}>
                  ± ₹
                  <input
                    inputMode="numeric"
                    value={adjust}
                    onChange={(event) => setAdjust(event.target.value)}
                    className={adminInput}
                  />
                </label>
                <label className={adminLabel}>
                  Note
                  <input
                    value={adjustNote}
                    onChange={(event) => setAdjustNote(event.target.value)}
                    required
                    className={adminInput}
                  />
                </label>
                <button type="submit" disabled={Boolean(busy)} className={`mt-6 ${adminPrimaryBtn}`}>
                  {busy === "adjust" ? "Saving…" : "Adjust"}
                </button>
              </form>
              <ul className="mt-4 space-y-1.5 text-sm text-secondary">
                {wallet.entries.length === 0 ? <li>No ledger rows.</li> : null}
                {wallet.entries.map((entry) => (
                  <li key={entry.id}>
                    {formatWhen(entry.createdAt)} · {entry.kind} · {entry.amountInr > 0 ? "+" : ""}
                    {formatINR(entry.amountInr)}
                    {entry.note ? ` · ${entry.note}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-secondary">Look up an email to see balance and ledger.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
