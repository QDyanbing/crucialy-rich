import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("incoming Git commit enumeration", () => {
  it("excludes the base and preserves every new commit in chronological graph order", () => {
    const fixture = createGitFixture();
    try {
      const from = fixture.commit("historical baseline");
      const first = fixture.commit("fix: first");
      const to = fixture.commit("docs: second");
      const result = runCommitCheck("listCommitIds", fixture.directory, {
        kind: "range",
        from,
        to,
      });
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual([first, to]);
      expect(fixture.git(["status", "--porcelain"])).toBe("");
    } finally {
      fixture.cleanup();
    }
  });
  it("accepts a verified empty range", () => {
    const fixture = createGitFixture();
    try {
      const sha = fixture.commit("test: root");
      const result = runCommitCheck("listCommitIds", fixture.directory, {
        kind: "range",
        from: sha,
        to: sha,
      });
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual([]);
    } finally {
      fixture.cleanup();
    }
  });
  it("does not turn a missing base into an empty successful range", () => {
    const fixture = createGitFixture();
    try {
      const to = fixture.commit("test: root");
      const result = runCommitCheck("listCommitIds", fixture.directory, {
        kind: "range",
        from: "f".repeat(40),
        to,
      });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("提交对象不可用");
    } finally {
      fixture.cleanup();
    }
  });
});
