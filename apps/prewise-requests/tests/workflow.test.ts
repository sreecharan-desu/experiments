import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/domain/errors";
import type { RequestRecord, Status, User } from "@/lib/domain/types";
import { assertTransition, availableActions } from "@/lib/domain/workflow";

const creator: User = { id: "c1", name: "C1", role: "Creator" };
const otherCreator: User = { id: "c2", name: "C2", role: "Creator" };
const reviewer: User = { id: "r1", name: "R1", role: "Reviewer" };

const req = (status: Status): RequestRecord => ({
  id: "x",
  title: "Laptop",
  description: "A new laptop for work",
  status,
  createdBy: "c1",
  createdAt: "",
  updatedAt: "",
});

const codeOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as AppError).code;
  }
  return "OK";
};

describe("assertTransition", () => {
  it("lets the owner submit a draft", () => {
    expect(assertTransition(req("Draft"), "submit", creator)).toBe("Submitted");
  });

  it("lets a reviewer approve or reject a submitted request", () => {
    expect(assertTransition(req("Submitted"), "approve", reviewer)).toBe("Approved");
    expect(assertTransition(req("Submitted"), "reject", reviewer)).toBe("Rejected");
  });

  it("lets the owner cancel before approval", () => {
    expect(assertTransition(req("Draft"), "cancel", creator)).toBe("Cancelled");
    expect(assertTransition(req("Submitted"), "cancel", creator)).toBe("Cancelled");
  });

  it("blocks the wrong role", () => {
    expect(codeOf(() => assertTransition(req("Draft"), "submit", reviewer))).toBe("FORBIDDEN");
    expect(codeOf(() => assertTransition(req("Submitted"), "approve", creator))).toBe("FORBIDDEN");
    expect(codeOf(() => assertTransition(req("Submitted"), "cancel", reviewer))).toBe("FORBIDDEN");
  });

  it("blocks creators acting on someone else's request", () => {
    expect(codeOf(() => assertTransition(req("Draft"), "submit", otherCreator))).toBe("FORBIDDEN");
    expect(codeOf(() => assertTransition(req("Draft"), "cancel", otherCreator))).toBe("FORBIDDEN");
  });

  it.each<[Status, "submit" | "approve" | "reject" | "cancel", User]>([
    ["Submitted", "submit", creator],
    ["Approved", "submit", creator],
    ["Draft", "approve", reviewer],
    ["Draft", "reject", reviewer],
    ["Approved", "reject", reviewer],
    ["Rejected", "approve", reviewer],
    ["Cancelled", "approve", reviewer],
    ["Approved", "cancel", creator],
    ["Rejected", "cancel", creator],
    ["Cancelled", "cancel", creator],
  ])("rejects %s -> %s as an invalid transition", (status, action, actor) => {
    expect(codeOf(() => assertTransition(req(status), action, actor))).toBe("INVALID_TRANSITION");
  });
});

describe("availableActions", () => {
  it("lists what each user can do", () => {
    expect(availableActions(req("Draft"), creator)).toEqual(["submit", "cancel"]);
    expect(availableActions(req("Submitted"), creator)).toEqual(["cancel"]);
    expect(availableActions(req("Submitted"), reviewer)).toEqual(["approve", "reject"]);
    expect(availableActions(req("Approved"), creator)).toEqual([]);
    expect(availableActions(req("Draft"), otherCreator)).toEqual([]);
  });
});
