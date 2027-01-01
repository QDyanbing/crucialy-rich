import { describe, expect, it } from "vitest";
import { invokeCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("commit warning diagnostics", () => {
  it("prints warnings with their commit and rule without rejecting valid commits", () => {
    const fixture = createGitFixture();
    try {
      const from = fixture.commit("test: warning root");
      const to = fixture.commit("docs: warning body\nbody without leading blank");
      const result = invokeCommitCheck([
        "--repository",
        fixture.directory,
        "--from",
        from,
        "--to",
        to,
      ]);
      expect(result.status).toBe(0);
      expect(result.stderr).toContain(`${to.slice(0, 12)} docs: warning body`);
      expect(result.stderr).toContain("warning body-leading-blank:");
      expect(result.stdout).toContain("1 个提交，0 个失败");
    } finally {
      fixture.cleanup();
    }
  });
});
