import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { invokeCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("commit repository environment isolation", () => {
  it("does not let an external shallow file hide incomplete history", () => {
    const origin = createGitFixture();
    const temporary = mkdtempSync(join(tmpdir(), "rich external history-"));
    const directory = join(temporary, "clone");
    const shallow = join(temporary, "empty shallow");
    try {
      const from = origin.commit("test: history root");
      const to = origin.commit("fix: history tip");
      execFileSync(
        "git",
        ["clone", "--depth=1", pathToFileURL(origin.directory).href, directory],
        { stdio: "pipe" },
      );
      writeFileSync(shallow, "");
      const result = invokeCommitCheck(
        ["--repository", directory, "--from", from, "--to", to],
        { GIT_SHALLOW_FILE: shallow },
      );
      expect(result.status).toBe(2);
      expect(result.stderr).toContain("浅克隆");
    } finally {
      rmSync(temporary, { recursive: true, force: true });
      origin.cleanup();
    }
  });
  it.each([
    "GIT_OBJECT_DIRECTORY",
    "GIT_ALTERNATE_OBJECT_DIRECTORIES",
    "GIT_INDEX_FILE",
  ])("ignores external storage override %s", (key) => {
    const target = createGitFixture();
    try {
      const from = target.commit("test: storage root");
      const to = target.commit("fix: storage incoming");
      const result = invokeCommitCheck(
        ["--repository", target.directory, "--from", from, "--to", to],
        { [key]: join(target.directory, "missing storage") },
      );
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("1 个提交，0 个失败");
    } finally {
      target.cleanup();
    }
  });
  it.each(["GIT_DIR", "GIT_COMMON_DIR", "combined"])(
    "uses the requested repository despite foreign %s",
    (kind) => {
      const target = createGitFixture();
      const foreign = createGitFixture();
      try {
        const from = target.commit("test: target root");
        const to = target.commit("fix: target incoming");
        foreign.commit("test: unrelated foreign root");
        const before = foreign.git(["show-ref"]);
        const environment: Record<string, string> =
          kind === "combined"
            ? {
                GIT_DIR: join(foreign.directory, ".git"),
                GIT_COMMON_DIR: join(foreign.directory, ".git"),
                GIT_WORK_TREE: foreign.directory,
                GIT_PREFIX: "foreign/",
                GIT_NAMESPACE: "foreign",
              }
            : { [kind]: join(foreign.directory, ".git") };
        const result = invokeCommitCheck(
          ["--repository", target.directory, "--from", from, "--to", to],
          environment,
        );
        expect(result.status).toBe(0);
        expect(result.stdout).toContain("1 个提交，0 个失败");
        expect(foreign.git(["show-ref"])).toBe(before);
      } finally {
        target.cleanup();
        foreign.cleanup();
      }
    },
  );
});
