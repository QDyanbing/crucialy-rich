import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";

const from = "a".repeat(40),
  to = "b".repeat(40);
describe("GitHub commit event ranges", () => {
  it("selects push before/after without trusting a separate environment SHA", () => {
    const result = runCommitCheck("planCommitEvent", "push", {
      before: from,
      after: to,
    });
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      kind: "range",
      from,
      to,
      source: "push",
    });
  });
  it("selects actual PR commits rather than its synthetic merge SHA", () => {
    const result = runCommitCheck("planCommitEvent", "pull_request", {
      pull_request: {
        base: { sha: from },
        head: { sha: to },
        merge_commit_sha: "c".repeat(40),
      },
    });
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      kind: "range",
      from,
      to,
      source: "pull_request",
    });
  });
  it.each(["workflow_dispatch", "pull_request_target", ""])(
    "does not silently skip unsupported event %s",
    (name) => {
      const result = runCommitCheck("planCommitEvent", name, {});
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("不支持提交范围事件");
    },
  );
  it("rejects missing PR bounds and malformed push IDs", () => {
    expect(
      runCommitCheck("planCommitEvent", "pull_request", { pull_request: {} }).status,
    ).toBe(1);
    expect(
      runCommitCheck("planCommitEvent", "push", { before: "--all", after: to }).status,
    ).toBe(1);
  });
});
