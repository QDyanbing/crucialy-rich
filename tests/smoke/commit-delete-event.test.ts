import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";

describe("deleted-branch event policy", () => {
  it("skips only a well-formed explicit delete event", () => {
    const result = runCommitCheck("planCommitEvent", "push", {
      before: "a".repeat(40),
      after: "0".repeat(40),
      deleted: true,
    });
    expect(result.status).toBe(0);
    const plan = JSON.parse(result.stdout);
    expect(plan.kind).toBe("skip");
    const ids = runCommitCheck("listCommitIds", "/nonexistent-repository", plan);
    expect(ids.status).toBe(0);
    expect(JSON.parse(ids.stdout)).toEqual([]);
  });
  it("does not silently treat a normal push with a zero head as deletion", () => {
    expect(
      runCommitCheck("planCommitEvent", "push", {
        before: "a".repeat(40),
        after: "0".repeat(40),
        deleted: false,
      }).status,
    ).toBe(1);
  });
  it("rejects contradictory deletion payloads", () => {
    expect(
      runCommitCheck("planCommitEvent", "push", {
        before: "a".repeat(40),
        after: "b".repeat(40),
        deleted: true,
      }).status,
    ).toBe(1);
    expect(
      runCommitCheck("planCommitEvent", "push", {
        before: "0".repeat(40),
        after: "0".repeat(40),
        deleted: true,
      }).status,
    ).toBe(1);
  });
});
