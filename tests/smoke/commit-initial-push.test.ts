import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("zero-base pushes", () => {
  it("includes the root commit and all reachable history on new branches", () => {
    const fixture = createGitFixture();
    try {
      const first = fixture.commit("historical message must not disappear");
      const to = fixture.commit("test: next");
      const selected = runCommitCheck("planCommitEvent", "push", {
        before: "0".repeat(40),
        after: to,
        created: true,
      });
      expect(selected.status).toBe(0);
      const plan = JSON.parse(selected.stdout);
      expect(plan.from).toBeNull();
      const result = runCommitCheck("listCommitIds", fixture.directory, plan);
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual([first, to]);
    } finally {
      fixture.cleanup();
    }
  });
  it("does not confuse a missing before field with an explicit zero boundary", () => {
    const result = runCommitCheck("planCommitEvent", "push", { after: "a".repeat(40) });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("完整 Git 提交 SHA");
  });
});
