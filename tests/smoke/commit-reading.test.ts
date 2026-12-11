import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("full Git commit messages", () => {
  it("preserves Chinese multiline bodies without conflating separate commits", () => {
    const fixture = createGitFixture();
    try {
      const message = "fix(core): 保留正文\n\n中文正文第一行。\n第二行。\n\nRefs: #12";
      const first = fixture.commit(message);
      const second = fixture.commit("docs: next message");
      const result = runCommitCheck("readCommitMessages", fixture.directory, [
        first,
        second,
      ]);
      expect(result.status).toBe(0);
      const records = JSON.parse(result.stdout);
      expect(records.map((record: { sha: string }) => record.sha)).toEqual([
        first,
        second,
      ]);
      expect(records[0].message.trimEnd()).toBe(message);
      expect(records[1].message.trimEnd()).toBe("docs: next message");
    } finally {
      fixture.cleanup();
    }
  });
  it("does not append Git notes to the message being linted", () => {
    const fixture = createGitFixture();
    try {
      const sha = fixture.commit("test: clean message");
      fixture.git(["notes", "add", "-m", "not part of the commit"]);
      fixture.git(["config", "log.showNotes", "true"]);
      const result = runCommitCheck("readCommitMessages", fixture.directory, [sha]);
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)[0].message.trimEnd()).toBe(
        "test: clean message",
      );
    } finally {
      fixture.cleanup();
    }
  });
  it("keeps malformed IDs out of Git message commands", () => {
    const fixture = createGitFixture();
    try {
      fixture.commit("test: root");
      const result = runCommitCheck("readCommitMessages", fixture.directory, ["--all"]);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("完整 Git 提交 SHA");
    } finally {
      fixture.cleanup();
    }
  });
});
