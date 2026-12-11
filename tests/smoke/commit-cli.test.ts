import { describe, expect, it } from "vitest";
import { invokeCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("commit range CLI", () => {
  it("passes explicit valid incoming commits without linting an old baseline", () => {
    const fixture = createGitFixture();
    try {
      const from = fixture.commit("old unformatted baseline");
      const to = fixture.commit("test: new valid message");
      const result = invokeCommitCheck([
        "--repository",
        fixture.directory,
        "--from",
        from,
        "--to",
        to,
      ]);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("1 个提交，0 个失败");
    } finally {
      fixture.cleanup();
    }
  });
  it("returns status one and identifies a bad incoming commit", () => {
    const fixture = createGitFixture();
    try {
      const from = fixture.commit("test: baseline");
      const to = fixture.commit("invalid incoming message");
      const result = invokeCommitCheck([
        "--repository",
        fixture.directory,
        "--from",
        from,
        "--to",
        to,
      ]);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(to.slice(0, 12));
      expect(result.stderr).toContain("type-empty");
    } finally {
      fixture.cleanup();
    }
  });
  it.each([
    ["--unknown"],
    ["--from", "a".repeat(40)],
    ["--repository", "x", "--repository", "y"],
    [],
  ])("rejects incomplete CLI context %j", (...args) => {
    const result = invokeCommitCheck(args);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("用法：");
    expect(result.stderr).not.toContain("at file:");
  });
  it("prints help without trying to infer a range", () => {
    const result = invokeCommitCheck(["--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("用法：");
  });
});
