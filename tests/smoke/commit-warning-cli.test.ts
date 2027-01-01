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
      expect(result.stdout).toContain("1 个提交，0 个失败，1 个警告");
    } finally {
      fixture.cleanup();
    }
  });
  it("aggregates warning rules across failing and valid commits", () => {
    const fixture = createGitFixture();
    try {
      const from = fixture.commit("test: mixed root");
      const bad = fixture.commit("invalid heading\nbody without leading blank");
      const to = fixture.commit("docs: valid heading\nbody without leading blank");
      const result = invokeCommitCheck([
        "--repository",
        fixture.directory,
        "--from",
        from,
        "--to",
        to,
      ]);
      expect(result.status).toBe(1);
      expect(result.stdout).toContain("2 个提交，1 个失败，2 个警告");
      expect(result.stderr).toContain(bad.slice(0, 12));
      expect(result.stderr).toContain(to.slice(0, 12));
      expect(result.stderr).toContain("type-empty");
      expect(result.stderr.match(/warning body-leading-blank:/g)).toHaveLength(2);
    } finally {
      fixture.cleanup();
    }
  });
  it("reports zero warnings for clean and empty ranges", () => {
    const fixture = createGitFixture();
    try {
      const from = fixture.commit("test: clean root");
      const to = fixture.commit("fix: clean tip");
      for (const [base, count] of [
        [from, 1],
        [to, 0],
      ] as const) {
        const result = invokeCommitCheck([
          "--repository",
          fixture.directory,
          "--from",
          base,
          "--to",
          to,
        ]);
        expect(result.status).toBe(0);
        expect(result.stdout).toContain(`${count} 个提交，0 个失败，0 个警告`);
        expect(result.stderr).toBe("");
      }
    } finally {
      fixture.cleanup();
    }
  });
});
