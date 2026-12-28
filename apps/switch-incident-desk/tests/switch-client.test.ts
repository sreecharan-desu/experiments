import { describe, expect, it, vi } from "vitest";
import { SwitchAgentClient } from "../src/protocol/switch-client.js";

const make = (fetchImpl: typeof fetch) =>
  new SwitchAgentClient({
    baseUrl: "http://switch.test/",
    agentId: "agent-1",
    apiKey: "test-token",
    fetchImpl,
  });

const msg = (sequence: number, addressed: boolean) =>
  JSON.stringify({ type: "message", sequence, payload: { addressed } });

describe("SwitchAgentClient", () => {
  it("normalizes the base URL and sends auth on operations", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ result: [] }), { status: 200 }));
    const c = make(f as unknown as typeof fetch);
    await c.listLinkedRooms("r1");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://switch.test/agents/agent-1/ops/list_linked_rooms");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
  });

  it("throws with status on failed operations", async () => {
    const f = async () => new Response("nope", { status: 500 });
    await expect(make(f as unknown as typeof fetch).readContext("r1")).rejects.toThrow(/\(500\): nope/);
  });

  it("reports non-ok heartbeats without parsing the body", async () => {
    for (const status of [404, 409, 500]) {
      const f = async () => new Response("x", { status });
      const beat = await make(f as unknown as typeof fetch).sendHeartbeat();
      expect(beat).toMatchObject({ ok: false, status });
    }
  });

  it("rejects malformed SSE data", async () => {
    const c = make(fetch);
    await expect(c.handleSseFrame("message", "{not json")).rejects.toThrow(/Malformed SSE/);
  });

  it("drops unaddressed messages when filter is addressed", async () => {
    const c = new SwitchAgentClient({
      baseUrl: "http://switch.test",
      agentId: "a",
      apiKey: "t",
      filter: "addressed",
      fetchImpl: fetch,
    });
    const seen: number[] = [];
    c.onMessage((e) => void seen.push(e.sequence));
    await c.handleSseFrame("message", msg(1, false), "1");
    await c.handleSseFrame("message", msg(2, true), "2");
    expect(seen).toEqual([2]);
    expect(c.currentCursor).toBe(2);
  });
});
