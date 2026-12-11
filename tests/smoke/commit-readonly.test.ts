import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { invokeCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("commit validation repository isolation", () => {
  it("preserves HEAD, references, staged changes and untracked content", () => {
    const fixture = createGitFixture();
    try {
      const from = fixture.commit("test: baseline");
      const to = fixture.commit("test: incoming");
      const staged = join(fixture.directory, "staged.txt");
      const untracked = join(fixture.directory, "untracked.txt");
      writeFileSync(staged, "staged content");
      fixture.git(["add", "staged.txt"]);
      writeFileSync(untracked, "untracked content");
      const before = {
        head: fixture.git(["rev-parse", "HEAD"]),
        refs: fixture.git(["show-ref"]),
        status: fixture.git(["status", "--porcelain"]),
        index: fixture.git(["diff", "--cached"]),
      };
      const result = invokeCommitCheck([
        "--repository",
        fixture.directory,
        "--from",
        from,
        "--to",
        to,
      ]);
      expect(result.status).toBe(0);
      expect(fixture.git(["rev-parse", "HEAD"])).toBe(before.head);
      expect(fixture.git(["show-ref"])).toBe(before.refs);
      expect(fixture.git(["status", "--porcelain"])).toBe(before.status);
      expect(fixture.git(["diff", "--cached"])).toBe(before.index);
      expect(readFileSync(staged, "utf8")).toBe("staged content");
      expect(readFileSync(untracked, "utf8")).toBe("untracked content");
    } finally {
      fixture.cleanup();
    }
  });

  it("validates original commit objects even when replacement refs mask their messages", () => {
    const fixture = createGitFixture();
    try {
      const from = fixture.commit("test: baseline");
      const bad = fixture.commit("invalid original message");
      const replacement = fixture.commit("test: replacement message");
      fixture.git(["replace", bad, replacement]);
      expect(fixture.git(["show", "--no-patch", "--format=%s", bad])).toBe(
        "test: replacement message",
      );
      const result = invokeCommitCheck([
        "--repository",
        fixture.directory,
        "--from",
        from,
        "--to",
        bad,
      ]);
      expect(result.status).toBe(1);
      expect(result.stdout).toContain("1 个提交，1 个失败");
      expect(result.stderr).toContain("invalid original message");
    } finally {
      fixture.cleanup();
    }
  });

  it.each([
    ["--fetch-missing", "--fetch-missing"],
    ["--from", "a".repeat(40), "--to", "b".repeat(40), "--event-name", "push"],
    ["--fetch-missing", "--from", "HEAD; touch sentinel", "--to", "b".repeat(40)],
  ])("rejects ambiguous or unsafe recovery arguments %j", (...args) => {
    const result = invokeCommitCheck(args);
    expect(result.status).toBe(2);
    expect(result.stderr).not.toContain("无法从 origin");
  });
});
