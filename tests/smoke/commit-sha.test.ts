import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";

describe("commit ID input boundaries", () => {
  it.each(["a".repeat(40), "F".repeat(64), "A".repeat(40)])(
    "accepts full object ID %s",
    (sha) => {
      const result = runCommitCheck("parseCommitSha", sha);
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toBe(sha.toLowerCase());
    },
  );
  it.each([
    "HEAD",
    "a".repeat(7),
    "--all",
    "a".repeat(40) + "\n",
    "x".repeat(40),
    "a".repeat(40) + ";echo unsafe",
  ])("rejects a ref or malformed ID %j", (sha) => {
    const result = runCommitCheck("parseCommitSha", sha);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("完整 Git 提交 SHA");
  });
  it("only permits zero IDs as explicit event boundaries", () => {
    expect(runCommitCheck("parseCommitSha", "0".repeat(40)).status).toBe(1);
    const result = runCommitCheck("parseCommitSha", "0".repeat(40), true);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toBeNull();
  });
});
