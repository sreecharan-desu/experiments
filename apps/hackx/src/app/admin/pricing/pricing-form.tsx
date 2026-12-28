"use client";

import { useState } from "react";
import { COURSE_LIST, discountedInr, type CourseId } from "@/lib/courses";
import { formatINR } from "@/lib/format";
import type { PublicCatalog, StoredCoupon } from "@/lib/offer";
import type { CommunityLink } from "@/lib/whatsapp";
import {
  adminCard,
  adminGhostBtn,
  adminInput,
  adminLabel,
  adminList,
  adminPrimaryBtn,
  adminStatusChip,
} from "../fields";
import { AdminNotice } from "../notice";

export function PricingForm({
  initialCatalog,
  initialCoupons,
  initialCommunity,
}: {
  initialCatalog: PublicCatalog;
  initialCoupons: StoredCoupon[];
  initialCommunity: Record<CourseId, CommunityLink>;
}) {
  const [prices, setPrices] = useState<Record<CourseId, string>>({
    "dsa-dev": String(initialCatalog.prices["dsa-dev"]),
    "aiml-dsa": String(initialCatalog.prices["aiml-dsa"]),
  });
  const [community, setCommunity] = useState(initialCommunity);
  const [coupons, setCoupons] = useState(initialCoupons);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("25");
  const [limit, setLimit] = useState("50");
  const [featured, setFeatured] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function parse(response: Response) {
    const data = (await response.json()) as {
      error?: string;
      catalog?: PublicCatalog;
      coupons?: StoredCoupon[];
      community?: Record<CourseId, CommunityLink>;
    };
    if (!response.ok) throw new Error(data.error || "Could not save.");
    if (data.coupons) setCoupons(data.coupons);
    if (data.catalog) {
      setPrices({
        "dsa-dev": String(data.catalog.prices["dsa-dev"]),
        "aiml-dsa": String(data.catalog.prices["aiml-dsa"]),
      });
    }
    if (data.community) setCommunity(data.community);
    return data;
  }

  async function savePrices(event: React.FormEvent) {
    event.preventDefault();
    setBusy("prices");
    setError("");
    setStatus("");
    try {
      await parse(
        await fetch("/api/admin/catalog", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prices: COURSE_LIST.map((course) => ({
              courseId: course.id,
              launchPriceInr: Number(prices[course.id]),
            })),
            community: COURSE_LIST.map((course) => ({
              courseId: course.id,
              whatsappUrl: community[course.id]?.url ?? "",
              whatsappEnabled: community[course.id]?.enabled ?? true,
            })),
          }),
        }),
      );
      setStatus("Prices and WhatsApp links are live.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save prices.");
    } finally {
      setBusy("");
    }
  }

  async function addCoupon(event: React.FormEvent) {
    event.preventDefault();
    setBusy("add");
    setError("");
    setStatus("");
    try {
      await parse(
        await fetch("/api/admin/catalog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            percent: Number(percent),
            limit: Number(limit),
            featured,
          }),
        }),
      );
      setCode("");
      setStatus("Coupon is live.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add coupon.");
    } finally {
      setBusy("");
    }
  }

  async function patch(body: Record<string, unknown>, ok: string) {
    setBusy(String(body.code ?? "coupon"));
    setError("");
    setStatus("");
    try {
      await parse(
        await fetch("/api/admin/catalog", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
      );
      setStatus(ok);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update coupon.");
    } finally {
      setBusy("");
    }
  }

  async function remove(couponCode: string) {
    if (!window.confirm(`Delete ${couponCode}?`)) return;
    setBusy(couponCode);
    setError("");
    setStatus("");
    try {
      await parse(
        await fetch("/api/admin/catalog", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: couponCode }),
        }),
      );
      setStatus("Coupon removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove coupon.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="space-y-6">
      <AdminNotice error={error} status={status} />
      <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={(event) => void savePrices(event)} className={adminCard}>
        <p className="text-sm font-medium text-secondary">Launch prices</p>
        <div className="mt-6 grid gap-4">
          {COURSE_LIST.map((course) => {
            const launch = Number(prices[course.id]) || 0;
            const preview = coupons.find((coupon) => coupon.active && coupon.featured && coupon.remaining > 0);
            return (
              <label key={course.id} className={adminLabel}>
                {course.name}
                <input
                  inputMode="numeric"
                  value={prices[course.id]}
                  onChange={(event) => setPrices((prev) => ({ ...prev, [course.id]: event.target.value }))}
                  className={adminInput}
                />
                {preview && launch > 0 ? (
                  <span className="mt-1.5 block text-[13px] font-normal text-secondary">
                    With {preview.code}: {formatINR(discountedInr(launch, preview.percent))}
                  </span>
                ) : null}
                <input
                  value={community[course.id]?.url ?? ""}
                  onChange={(event) =>
                    setCommunity((prev) => ({
                      ...prev,
                      [course.id]: {
                        courseId: course.id,
                        url: event.target.value,
                        enabled: prev[course.id]?.enabled ?? true,
                      },
                    }))
                  }
                  placeholder="https://chat.whatsapp.com/…"
                  className={adminInput}
                />
                <label className="mt-2 flex items-center gap-2 text-sm font-normal text-primary">
                  <input
                    type="checkbox"
                    checked={community[course.id]?.enabled ?? true}
                    onChange={(event) =>
                      setCommunity((prev) => ({
                        ...prev,
                        [course.id]: {
                          courseId: course.id,
                          url: prev[course.id]?.url ?? "",
                          enabled: event.target.checked,
                        },
                      }))
                    }
                  />
                  Show WhatsApp after purchase
                </label>
              </label>
            );
          })}
        </div>
        <button type="submit" disabled={Boolean(busy)} className={`mt-4 ${adminPrimaryBtn}`}>
          {busy === "prices" ? "Saving…" : "Save"}
        </button>
      </form>

      <div className="space-y-4">
      <form onSubmit={(event) => void addCoupon(event)} className={adminCard}>
        <p className="text-sm font-medium text-secondary">Coupons</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className={adminLabel}>
            Code
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="HACK25"
              className={`${adminInput} font-mono`}
            />
          </label>
          <label className={adminLabel}>
            Percent off
            <input
              inputMode="numeric"
              value={percent}
              onChange={(event) => setPercent(event.target.value)}
              className={adminInput}
            />
          </label>
          <label className={adminLabel}>
            First N students
            <input
              inputMode="numeric"
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
              className={adminInput}
            />
          </label>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm text-primary">
          <input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} />
          Show this on the homepage
        </label>
        <button type="submit" disabled={Boolean(busy)} className={`mt-4 ${adminPrimaryBtn}`}>
          {busy === "add" ? "Adding…" : "Add coupon"}
        </button>
      </form>

      <ul className={adminList}>
            {coupons.length === 0 ? (
              <li className="px-5 py-8 text-sm text-secondary">No coupons yet.</li>
            ) : (
              coupons.map((coupon) => (
                <li
                  key={coupon.code}
                  className="flex flex-col gap-3 px-4 py-4 transition-colors duration-300 hover:bg-primary/[0.02] sm:px-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-mono text-sm text-primary">{coupon.code}</p>
                    <span className={adminStatusChip}>{coupon.percent}% off</span>
                    <span className={adminStatusChip}>
                      {coupon.remaining} / {coupon.limit} left
                    </span>
                    <span className={adminStatusChip}>{coupon.active ? "On" : "Off"}</span>
                    {coupon.featured ? <span className={adminStatusChip}>homepage</span> : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() =>
                        void patch(
                          { code: coupon.code, active: !coupon.active },
                          coupon.active ? "Coupon turned off." : "Coupon turned on.",
                        )
                      }
                      className={adminGhostBtn}
                    >
                      {coupon.active ? "Turn off" : "Turn on"}
                    </button>
                    {!coupon.featured ? (
                      <button
                        type="button"
                        disabled={Boolean(busy)}
                        onClick={() => void patch({ code: coupon.code, featured: true }, "This coupon is on the homepage.")}
                        className={adminGhostBtn}
                      >
                        Homepage
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => void remove(coupon.code)}
                      className={adminGhostBtn}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
      </div>
      </div>
    </div>
  );
}
