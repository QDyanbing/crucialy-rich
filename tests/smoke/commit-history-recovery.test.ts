import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("explicit history recovery", () => {
  it("fails offline on a shallow clone, then explicitly restores the complete range", () => {
    const origin = createGitFixture();
    const directory = mkdtempSync(join(tmpdir(), "rich shallow clone-"));
    try {
      const from = origin.commit("test: root"),
        first = origin.commit("fix: first"),
        to = origin.commit("docs: second");
      execFileSync(
        "git",
        ["clone", "--depth=1", pathToFileURL(origin.directory).href, directory],
        { stdio: "pipe" },
      );
      const plan = { kind: "range", from, to };
      const offline = runCommitCheck("listCommitIds", directory, plan);
      expect(offline.status).toBe(1);
      expect(offline.stderr).toContain("浅克隆");
      const fetched = runCommitCheck("listCommitIds", directory, plan, true);
      expect(fetched.status).toBe(0);
      expect(JSON.parse(fetched.stdout)).toEqual([first, to]);
    } finally {
      rmSync(directory, { recursive: true, force: true });
      origin.cleanup();
    }
  });
  it("recovers an absent divergent boundary without assuming it is an ancestor", () => {
    const origin = createGitFixture();
    const directory = mkdtempSync(join(tmpdir(), "rich divergent clone-"));
    try {
      const base = origin.commit("test: root"),
        from = origin.commit("fix: old branch");
      origin.git(["checkout", "-b", "replacement-branch", base]);
      const to = origin.commit("fix: replacement");
      execFileSync(
        "git",
        [
          "clone",
          "--single-branch",
          "--branch",
          "replacement-branch",
          pathToFileURL(origin.directory).href,
          directory,
        ],
        { stdio: "pipe" },
      );
      expect(runCommitCheck("resolveCommit", directory, from).status).toBe(1);
      const result = runCommitCheck(
        "listCommitIds",
        directory,
        { kind: "range", from, to },
        true,
      );
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual([to]);
    } finally {
      rmSync(directory, { recursive: true, force: true });
      origin.cleanup();
    }
  });
  it("does not skip unavailable boundaries when recovery fails", () => {
    const fixture = createGitFixture();
    try {
      fixture.commit("test: root");
      const result = runCommitCheck(
        "resolveCommit",
        fixture.directory,
        "f".repeat(40),
        true,
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("无法从 origin 获取");
    } finally {
      fixture.cleanup();
    }
  });
});
