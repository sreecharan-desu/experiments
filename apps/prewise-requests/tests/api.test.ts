import { beforeEach, describe, expect, it } from "vitest";
import { GET as listRequests, POST as createRequest } from "@/app/api/requests/route";
import { GET as getRequest, PATCH as patchRequest } from "@/app/api/requests/[id]/route";
import { POST as transition } from "@/app/api/requests/[id]/transitions/route";
import { MemoryStore } from "@/lib/store/memory";

const CREATOR = "u-creator-1";
const OTHER_CREATOR = "u-creator-2";
const REVIEWER = "u-reviewer-1";

const call = (method: string, path: string, user?: string, body?: unknown) =>
  new Request(`http://test${path}`, {
    method,
    headers: { "content-type": "application/json", ...(user ? { "x-user-id": user } : {}) },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

async function create(user = CREATOR) {
  const res = await createRequest(
    call("POST", "/api/requests", user, { title: "New laptop", description: "Need a laptop for the new hire" }),
  );
  return (await res.json()).data;
}

const act = (id: string, user: string, action: string) =>
  transition(call("POST", `/api/requests/${id}/transitions`, user, { action }), ctx(id));

beforeEach(() => {
  (globalThis as { __requestStore?: unknown }).__requestStore = new MemoryStore();
});

describe("POST /api/requests", () => {
  it("creates a Draft owned by the creator", async () => {
    const r = await create();
    expect(r.status).toBe("Draft");
    expect(r.createdBy).toBe(CREATOR);
    expect(r.availableActions).toEqual(["submit", "cancel"]);
  });

  it("rejects missing or invalid fields with 400 and field details", async () => {
    const res = await createRequest(call("POST", "/api/requests", CREATOR, { title: "" }));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    const paths = body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toContain("title");
    expect(paths).toContain("description");
  });

  it("rejects unknown fields and bad JSON", async () => {
    const extra = await createRequest(
      call("POST", "/api/requests", CREATOR, { title: "abc", description: "long enough text", status: "Approved" }),
    );
    expect(extra.status).toBe(400);
    const bad = await createRequest(call("POST", "/api/requests", CREATOR, "{not json"));
    expect(bad.status).toBe(400);
  });

  it("requires a known user and the Creator role", async () => {
    expect((await createRequest(call("POST", "/api/requests", undefined, {}))).status).toBe(401);
    expect((await createRequest(call("POST", "/api/requests", "nobody", {}))).status).toBe(401);
    const res = await createRequest(
      call("POST", "/api/requests", REVIEWER, { title: "abc", description: "long enough text" }),
    );
    expect(res.status).toBe(403);
  });
});

describe("workflow over HTTP", () => {
  it("runs the happy path: create, submit, approve", async () => {
    const r = await create();
    expect((await act(r.id, CREATOR, "submit")).status).toBe(200);
    const approved = await act(r.id, REVIEWER, "approve");
    expect(approved.status).toBe(200);
    expect((await approved.json()).data.status).toBe("Approved");

    const detail = await (await getRequest(call("GET", `/api/requests/${r.id}`, CREATOR), ctx(r.id))).json();
    expect(detail.data.history.map((h: { to: string }) => h.to)).toEqual(["Draft", "Submitted", "Approved"]);
  });

  it("blocks a reviewer from approving a draft (they cannot even see it)", async () => {
    const r = await create();
    const res = await act(r.id, REVIEWER, "approve");
    expect(res.status).toBe(404);
  });

  it("returns 409 for invalid transitions", async () => {
    const r = await create();
    await act(r.id, CREATOR, "submit");
    const again = await act(r.id, CREATOR, "submit");
    expect(again.status).toBe(409);
    expect((await again.json()).error.code).toBe("INVALID_TRANSITION");

    await act(r.id, REVIEWER, "approve");
    const cancel = await act(r.id, CREATOR, "cancel");
    expect(cancel.status).toBe(409);
    expect((await cancel.json()).error.details.currentStatus).toBe("Approved");
  });

  it("returns 403 when the role is wrong", async () => {
    const r = await create();
    await act(r.id, CREATOR, "submit");
    expect((await act(r.id, CREATOR, "approve")).status).toBe(403);
    expect((await act(r.id, REVIEWER, "cancel")).status).toBe(403);
  });

  it("lets a creator cancel a submitted request", async () => {
    const r = await create();
    await act(r.id, CREATOR, "submit");
    const res = await act(r.id, CREATOR, "cancel");
    expect((await res.json()).data.status).toBe("Cancelled");
  });

  it("validates the action and the id", async () => {
    const r = await create();
    expect((await act(r.id, CREATOR, "publish")).status).toBe(400);
    expect((await act("not-a-uuid", CREATOR, "submit")).status).toBe(400);
    expect((await act("00000000-0000-4000-8000-000000000000", CREATOR, "submit")).status).toBe(404);
  });
});

describe("visibility and editing", () => {
  it("shows creators only their own requests and reviewers everything but drafts", async () => {
    const mine = await create(CREATOR);
    await create(OTHER_CREATOR);
    await act(mine.id, CREATOR, "submit");

    const own = await (await listRequests(call("GET", "/api/requests", CREATOR))).json();
    expect(own.data).toHaveLength(1);

    const reviewerView = await (await listRequests(call("GET", "/api/requests", REVIEWER))).json();
    expect(reviewerView.data.map((r: { id: string }) => r.id)).toEqual([mine.id]);

    const drafts = await (await listRequests(call("GET", "/api/requests?status=Draft", REVIEWER))).json();
    expect(drafts.data).toEqual([]);

    expect((await listRequests(call("GET", "/api/requests?status=Open", CREATOR))).status).toBe(400);
    expect((await getRequest(call("GET", `/api/requests/${mine.id}`, OTHER_CREATOR), ctx(mine.id))).status).toBe(404);
  });

  it("allows editing only while Draft", async () => {
    const r = await create();
    const ok = await patchRequest(call("PATCH", `/api/requests/${r.id}`, CREATOR, { title: "Updated title" }), ctx(r.id));
    expect((await ok.json()).data.title).toBe("Updated title");

    await act(r.id, CREATOR, "submit");
    const late = await patchRequest(call("PATCH", `/api/requests/${r.id}`, CREATOR, { title: "Too late" }), ctx(r.id));
    expect(late.status).toBe(409);

    const empty = await patchRequest(call("PATCH", `/api/requests/${r.id}`, CREATOR, {}), ctx(r.id));
    expect(empty.status).toBe(400);
  });
});
