import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";

describe("shared commitlint policy", () => {
  it.each([
    "fix: repair input",
    "docs: 更新中文文档",
    "feat(core)!: change model",
    "ci: Update checks",
    `docs: ${"x".repeat(94)}`,
  ])("accepts %s", (message) => {
    const result = runCommitCheck("lintCommitMessages", [{ sha: "fixture", message }]);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)[0].valid).toBe(true);
  });
  it.each(["bad message", "unknown: change", "fix:", `docs: ${"x".repeat(95)}`])(
    "rejects invalid message %s",
    (message) => {
      const result = runCommitCheck("lintCommitMessages", [
        { sha: "fixture", message },
      ]);
      expect(result.status).toBe(0);
      const report = JSON.parse(result.stdout)[0];
      expect(report.valid).toBe(false);
      expect(report.errors.length).toBeGreaterThan(0);
    },
  );
  it("preserves multiline bodies and the existing default merge ignore policy", () => {
    const result = runCommitCheck("lintCommitMessages", [
      { sha: "body", message: "fix: repair input\n\n详细说明。\n\nRefs: #1" },
      { sha: "merge", message: "Merge branch 'feature'" },
    ]);
    expect(result.status).toBe(0);
    expect(
      JSON.parse(result.stdout).map((report: { valid: boolean }) => report.valid),
    ).toEqual([true, true]);
  });
});
