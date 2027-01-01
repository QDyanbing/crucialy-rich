import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { invokeCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("commit repository environment isolation", () => {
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
