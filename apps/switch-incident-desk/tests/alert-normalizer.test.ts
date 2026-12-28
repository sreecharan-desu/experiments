import { describe, expect, it } from "vitest";
import {
  formatAlertForSwitchRoom,
  normalizeAlertmanagerPayload,
  type AlertmanagerWebhookPayload,
} from "../src/webhook/alert-normalizer.js";

const alert = (over: Record<string, unknown> = {}) => ({
  status: "firing" as const,
  labels: {},
  annotations: {},
  startsAt: "2026-10-27T14:18:00Z",
  ...over,
});

describe("normalizeAlertmanagerPayload", () => {
  it("skips resolved alerts", () => {
    const out = normalizeAlertmanagerPayload({
      status: "firing",
      alerts: [alert({ status: "resolved" }), alert({ labels: { incident_id: "a" } })],
    });
    expect(out.map((a) => a.incidentId)).toEqual(["a"]);
  });

  it("derives ids from fingerprint, then position", () => {
    const out = normalizeAlertmanagerPayload({
      status: "firing",
      alerts: [alert({ fingerprint: "abcdef1234567890" }), alert()],
    });
    expect(out[0].incidentId).toBe("abcdef12");
    expect(out[1].incidentId).toBe("inc-2");
  });

  it("applies defaults and maps unknown severity to warning", () => {
    const [a] = normalizeAlertmanagerPayload({
      status: "firing",
      alerts: [alert({ labels: { severity: "page", alertname: "HighLatency" } })],
    });
    expect(a.severity).toBe("warning");
    expect(a.summary).toBe("HighLatency");
    expect(a.service).toBe("payments-api");
  });

  it("tolerates missing labels and annotations", () => {
    const [a] = normalizeAlertmanagerPayload({
      status: "firing",
      alerts: [{ status: "firing", startsAt: "t" }],
    } as unknown as AlertmanagerWebhookPayload);
    expect(a.endpoint).toBe("/v1/checkout/authorize");
  });

  it("rejects payloads without an alerts array", () => {
    expect(() => normalizeAlertmanagerPayload({} as AlertmanagerWebhookPayload)).toThrow(TypeError);
  });

  it("formats a room message", () => {
    const [a] = normalizeAlertmanagerPayload({
      status: "firing",
      alerts: [alert({ labels: { incident_id: "inc-1", severity: "critical" } })],
    });
    expect(formatAlertForSwitchRoom(a)).toContain("[inc-1] CRITICAL");
  });
});
