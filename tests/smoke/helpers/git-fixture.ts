import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function createGitFixture() {
  const directory = mkdtempSync(join(tmpdir(), "rich commit fixture-"));
  function git(args: string[], input?: string) {
    return execFileSync(
      "git",
      [
        "-c",
        "core.hooksPath=/dev/null",
        "-c",
        "commit.gpgSign=false",
        "-c",
        "user.name=Commit Fixture",
        "-c",
        "user.email=fixture@example.invalid",
        "-C",
        directory,
        ...args,
      ],
      {
        encoding: "utf8",
        ...(input !== undefined ? { input } : {}),
        timeout: 10_000,
        stdio: ["pipe", "pipe", "pipe"],
      },
    ).trim();
  }
  git(["init", "--initial-branch=master"]);
  return {
    directory,
    git,
    commit(message: string) {
      git(["commit", "--allow-empty", "-m", message]);
      return git(["rev-parse", "HEAD"]);
    },
    cleanup() {
      rmSync(directory, { recursive: true, force: true });
    },
  };
}
