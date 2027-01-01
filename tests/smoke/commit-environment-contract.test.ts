import { describe, expect, it } from "vitest";
import { runCommitCheck } from "./helpers/commit-checks";

describe("repository Git environment contract", () => {
  it("preserves executable discovery, authentication and runtime config", () => {
    const environment = {
      PATH: "/fixture/bin",
      HOME: "/fixture/home",
      SSH_AUTH_SOCK: "/fixture/agent",
      GIT_SSH_COMMAND: "fixture-ssh",
      GIT_ASKPASS: "/fixture/askpass",
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: "credential.helper",
      GIT_CONFIG_VALUE_0: "fixture-helper",
      GIT_CONFIG_PARAMETERS: "'color.ui'='false'",
      GIT_CONFIG_GLOBAL: "/fixture/gitconfig",
      GIT_TERMINAL_PROMPT: "0",
      GIT_NO_LAZY_FETCH: "1",
    };
    const result = runCommitCheck("repositoryGitEnvironment", environment);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual(environment);
  });

  it.each([
    "GIT_DIR",
    "GIT_COMMON_DIR",
    "GIT_WORK_TREE",
    "GIT_IMPLICIT_WORK_TREE",
    "GIT_PREFIX",
    "GIT_NAMESPACE",
    "GIT_OBJECT_DIRECTORY",
    "GIT_ALTERNATE_OBJECT_DIRECTORIES",
    "GIT_INDEX_FILE",
    "GIT_SHALLOW_FILE",
    "GIT_GRAFT_FILE",
    "GIT_REPLACE_REF_BASE",
  ])("removes repository-scoped %s without dropping unrelated settings", (key) => {
    const result = runCommitCheck("repositoryGitEnvironment", {
      [key]: "fixture",
      PATH: "/fixture/bin",
    });
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({ PATH: "/fixture/bin" });
  });
});
