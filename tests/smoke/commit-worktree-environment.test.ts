import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { invokeCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("nonstandard repository layouts", () => {
  it.each(["linked-worktree", "bare"])(
    "checks a %s despite foreign repository variables",
    (layout) => {
      const target = createGitFixture();
      const foreign = createGitFixture();
      const temporary = mkdtempSync(join(tmpdir(), "rich repository layout-"));
      const directory = join(temporary, "requested repository");
      try {
        const from = target.commit("test: layout root");
        const to = target.commit("fix: layout tip");
        foreign.commit("test: foreign layout");
        if (layout === "linked-worktree") {
          target.git(["worktree", "add", "--detach", directory, to]);
          expect(statSync(join(directory, ".git")).isFile()).toBe(true);
        } else {
          execFileSync("git", ["clone", "--bare", target.directory, directory], {
            stdio: "pipe",
          });
        }
        const result = invokeCommitCheck(
          ["--repository", directory, "--from", from, "--to", to],
          {
            GIT_DIR: join(foreign.directory, ".git"),
            GIT_COMMON_DIR: join(foreign.directory, ".git"),
            GIT_WORK_TREE: foreign.directory,
          },
        );
        expect(result.status).toBe(0);
        expect(result.stdout).toContain("1 个提交，0 个失败");
        expect(foreign.git(["status", "--porcelain"])).toBe("");
      } finally {
        rmSync(temporary, { recursive: true, force: true });
        foreign.cleanup();
        target.cleanup();
      }
    },
  );
});
