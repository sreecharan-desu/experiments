import { describe, expect, it } from "vitest";
import { MemoryStore } from "@/lib/store/memory";
import type { RequestRecord } from "@/lib/domain/types";

const record = (over: Partial<RequestRecord> = {}): RequestRecord => ({
  id: "11111111-1111-4111-8111-111111111111",
  title: "Title",
  description: "A long enough description",
  status: "Draft",
  createdBy: "u-creator-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...over,
});

describe("MemoryStore", () => {
  it("records history and only changes status from the expected status", async () => {
    const store = new MemoryStore();
    await store.create(record());
    const id = record().id;

    expect(await store.changeStatus(id, "Submitted", "Approved", "u-reviewer-1")).toBeNull();
    const next = await store.changeStatus(id, "Draft", "Submitted", "u-creator-1");
    expect(next?.status).toBe("Submitted");
    // a second writer holding the stale status loses
    expect(await store.changeStatus(id, "Draft", "Cancelled", "u-creator-1")).toBeNull();

    const history = await store.history(id);
    expect(history.map((h) => [h.from, h.to])).toEqual([
      [null, "Draft"],
      ["Draft", "Submitted"],
    ]);
  });

  it("refuses field updates unless the status matches", async () => {
    const store = new MemoryStore();
    await store.create(record({ status: "Submitted" }));
    expect(await store.updateFields(record().id, { title: "New" }, "Draft")).toBeNull();
  });

  it("filters by creator and status, newest first, and returns copies", async () => {
    const store = new MemoryStore();
    await store.create(record());
    await store.create(
      record({ id: "22222222-2222-4222-8222-222222222222", createdBy: "u-creator-2", createdAt: "2026-02-01T00:00:00.000Z" }),
    );
    expect((await store.list({})).map((r) => r.createdBy)).toEqual(["u-creator-2", "u-creator-1"]);
    expect(await store.list({ createdBy: "u-creator-1" })).toHaveLength(1);
    expect(await store.list({ statuses: ["Approved"] })).toEqual([]);

    const copy = await store.get(record().id);
    copy!.title = "mutated";
    expect((await store.get(record().id))?.title).toBe("Title");
  });
});
