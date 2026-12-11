import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { invokeCommitCheck } from "./helpers/commit-checks";
import { createGitFixture } from "./helpers/git-fixture";

describe("commit event CLI integration", () => {
  it("uses the real pull request head and reports every invalid incoming message", () => {
    const fixture = createGitFixture();
    try {
      const base = fixture.commit("old baseline");
      const first = fixture.commit("first invalid message");
      fixture.commit("test: valid middle commit");
      const head = fixture.commit("second invalid message");
      const path = join(fixture.directory, "event.json");
      writeFileSync(
        path,
        JSON.stringify({
          pull_request: {
            base: { sha: base },
            head: { sha: head },
            merge_commit_sha: "f".repeat(40),
          },
        }),
      );
      const result = invokeCommitCheck(["--repository", fixture.directory], {
        GITHUB_EVENT_NAME: "pull_request",
        GITHUB_EVENT_PATH: path,
      });
      expect(result.status).toBe(1);
      expect(result.stdout).toContain("3 个提交，2 个失败");
      expect(result.stderr).toContain(first.slice(0, 12));
      expect(result.stderr).toContain(head.slice(0, 12));
      expect(result.stderr).not.toContain(base.slice(0, 12));
    } finally {
      fixture.cleanup();
    }
  });

  it("checks root messages for an initial push but skips an explicit deletion", () => {
    const fixture = createGitFixture();
    try {
      const head = fixture.commit("invalid root message");
      const path = join(fixture.directory, "event.json");
      const args = [
        "--repository",
        fixture.directory,
        "--event",
        path,
        "--event-name",
        "push",
      ];
      writeFileSync(path, JSON.stringify({ before: "0".repeat(40), after: head }));
      expect(invokeCommitCheck(args).status).toBe(1);
      writeFileSync(
        path,
        JSON.stringify({ before: head, after: "0".repeat(40), deleted: true }),
      );
      const result = invokeCommitCheck([...args, "--fetch-missing"]);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("分支删除事件");
    } finally {
      fixture.cleanup();
    }
  });

  it.each(["{broken json", "null", "{}"])(
    "fails closed on unusable event data %s",
    (payload) => {
      const fixture = createGitFixture();
      try {
        const path = join(fixture.directory, "event.json");
        writeFileSync(path, payload);
        const result = invokeCommitCheck(["--event", path, "--event-name", "push"]);
        expect(result.status).toBe(2);
        expect(result.stderr).toContain("提交信息检查失败");
        expect(result.stdout).not.toContain("0 个失败");
      } finally {
        fixture.cleanup();
      }
    },
  );
});
