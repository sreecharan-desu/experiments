import { test } from "node:test";
import assert from "node:assert/strict";
import {
  transformSiteData,
  hasUrgentAnnouncement,
  isValidEmail,
  impactKey,
  appendKey,
  matchesAdminShortcut,
  type ComponentEntry,
} from "../lib/site.ts";

const fallback: ComponentEntry[] = [
  { component: "HomePage", data: { old: true } },
  { component: "UrgentHelpAlert", data: { title: "urgent" } },
];

const fullPayload = () => ({
  hero: {}, about: {}, help: {}, campaigns: {}, impact: {}, gallery: {}, homepage: { fresh: true },
  announcements: { announcements: [{ priority: "high" }] },
});

test("transformSiteData maps a complete payload and keeps fallback-only components", () => {
  const out = transformSiteData(fullPayload(), fallback)!;
  assert.equal(out.length, 9);
  assert.deepEqual(out.find((c) => c.component === "HomePage")?.data, { fresh: true });
  assert.ok(out.some((c) => c.component === "UrgentHelpAlert"));
});

test("transformSiteData rejects incomplete or invalid payloads", () => {
  for (const bad of [null, undefined, "x", 42, {}, { ...fullPayload(), gallery: undefined }]) {
    assert.equal(transformSiteData(bad, fallback), null);
  }
});

test("hasUrgentAnnouncement handles high priority, none, and malformed data", () => {
  const mk = (data: unknown): ComponentEntry[] => [{ component: "AnnouncementsPreview", data }];
  assert.equal(hasUrgentAnnouncement(mk({ announcements: [{ priority: "high" }] })), true);
  assert.equal(hasUrgentAnnouncement(mk({ announcements: [{ priority: "low" }] })), false);
  assert.equal(hasUrgentAnnouncement(mk({})), false);
  assert.equal(hasUrgentAnnouncement(mk(undefined)), false);
  assert.equal(hasUrgentAnnouncement([]), false);
});

test("isValidEmail", () => {
  assert.equal(isValidEmail("a@b.co"), true);
  assert.equal(isValidEmail("  a@b.co "), true);
  for (const bad of ["", "a", "a@b", "a b@c.d", "@b.c"]) assert.equal(isValidEmail(bad), false);
});

test("impactKey thresholds", () => {
  assert.equal(impactKey(99), "default");
  assert.equal(impactKey(999), "default");
  assert.equal(impactKey(1000), "1000-4999");
  assert.equal(impactKey(4999), "1000-4999");
  assert.equal(impactKey(5000), "5000+");
});

test("admin shortcut buffer", () => {
  let buf = "";
  for (const k of "xxadmin") buf = appendKey(buf, k);
  assert.equal(matchesAdminShortcut(buf), true);
  assert.equal(appendKey("ab", "Shift"), "ab");
  assert.equal(appendKey("ab", undefined), "ab");
  assert.equal(appendKey("ab", "C"), "abc");
  assert.equal(appendKey("0123456789", "a"), "123456789a");
  assert.equal(matchesAdminShortcut("adm1n"), false);
});
