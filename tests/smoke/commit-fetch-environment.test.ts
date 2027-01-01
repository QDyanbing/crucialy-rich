import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { invokeCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("history recovery with inherited foreign context", () => {
  it("fetches only into the requested repository and only with opt-in", () => {
    const origin = createGitFixture();
    const foreign = createGitFixture();
    const directory = mkdtempSync(join(tmpdir(), "rich isolated fetch-"));
    try {
      const from = origin.commit("test: fetch root");
      origin.commit("fix: fetch middle");
      const to = origin.commit("docs: fetch tip");
      foreign.commit("test: foreign root");
      const beforeRefs = foreign.git(["show-ref"]);
      const beforeStatus = foreign.git(["status", "--porcelain"]);
      const index = join(foreign.directory, ".git", "index");
      const beforeIndex = readFileSync(index);
      execFileSync(
        "git",
        ["clone", "--depth=1", pathToFileURL(origin.directory).href, directory],
        { stdio: "pipe" },
      );
      const args = ["--repository", directory, "--from", from, "--to", to];
      const environment = {
        GIT_DIR: join(foreign.directory, ".git"),
        GIT_COMMON_DIR: join(foreign.directory, ".git"),
        GIT_WORK_TREE: foreign.directory,
        GIT_INDEX_FILE: index,
      };
      const offline = invokeCommitCheck(args, environment);
      expect(offline.status).toBe(2);
      expect(offline.stderr).toContain("浅克隆");
      expect(existsSync(join(directory, ".git", "FETCH_HEAD"))).toBe(false);
      const recovered = invokeCommitCheck([...args, "--fetch-missing"], environment);
      expect(recovered.status).toBe(0);
      expect(recovered.stdout).toContain("2 个提交，0 个失败");
      expect(existsSync(join(directory, ".git", "shallow"))).toBe(false);
      expect(existsSync(join(directory, ".git", "FETCH_HEAD"))).toBe(true);
      expect(existsSync(join(foreign.directory, ".git", "FETCH_HEAD"))).toBe(false);
      expect(foreign.git(["show-ref"])).toBe(beforeRefs);
      expect(foreign.git(["status", "--porcelain"])).toBe(beforeStatus);
      expect(readFileSync(index)).toEqual(beforeIndex);
    } finally {
      rmSync(directory, { recursive: true, force: true });
      foreign.cleanup();
      origin.cleanup();
    }
  });
});
