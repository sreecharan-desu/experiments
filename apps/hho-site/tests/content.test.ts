import { test } from "node:test";
import assert from "node:assert/strict";
import { apiData } from "../lib/api.ts";

test("static content has unique components and the ones the page needs", () => {
  const names = apiData.map((c) => c.component);
  assert.equal(new Set(names).size, names.length);
  for (const n of ["HomePage", "AnnouncementsPreview", "UrgentHelpAlert", "DriveGallery"]) {
    assert.ok(names.includes(n), `missing ${n}`);
  }
});

test("donation impact messages cover every tier", () => {
  const home = apiData.find((c) => c.component === "HomePage")!.data as any;
  const msgs = home.donatePopup.impactMessages;
  for (const k of ["5000+", "1000-4999", "default"]) assert.ok(msgs[k]);
});
