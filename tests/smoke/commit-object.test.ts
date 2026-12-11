import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("Git commit object boundaries", () => {
  it("verifies objects in a repository whose path contains spaces", () => {
    const fixture = createGitFixture();
    try {
      const sha = fixture.commit("test: root");
      const result = runCommitCheck("resolveCommit", fixture.directory, sha);
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toBe(sha);
    } finally {
      fixture.cleanup();
    }
  });
  it("fails closed for unavailable objects instead of producing an empty range", () => {
    const fixture = createGitFixture();
    try {
      fixture.commit("test: root");
      const result = runCommitCheck("resolveCommit", fixture.directory, "f".repeat(40));
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("提交对象不可用");
    } finally {
      fixture.cleanup();
    }
  });
  it("rejects an existing blob and an annotated tag as commit boundaries", () => {
    const fixture = createGitFixture();
    try {
      fixture.commit("test: root");
      const blob = fixture.git(["hash-object", "-w", "--stdin"], "fixture");
      expect(runCommitCheck("resolveCommit", fixture.directory, blob).status).toBe(1);
      fixture.git([
        "-c",
        "tag.gpgSign=false",
        "tag",
        "-a",
        "fixture-tag",
        "-m",
        "fixture",
      ]);
      const tag = fixture.git(["rev-parse", "fixture-tag"]);
      const result = runCommitCheck("resolveCommit", fixture.directory, tag);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("必须直接指向 commit");
    } finally {
      fixture.cleanup();
    }
  });
});
