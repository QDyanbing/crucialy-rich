import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { candidate, runCandidateCheck } from "./helpers/release-candidate";

const note = readFileSync(
  new URL("../../docs/release-notes/0.1.0.md", import.meta.url),
  "utf8",
);
describe("release note candidate identity", () => {
  it("accepts the actual versioned release note", () => {
    expect(runCandidateCheck("validateReleaseNote", candidate, note).status).toBe(0);
  });
  it.each([
    note.replace("# crucialy-rich 0.1.0", "# crucialy-rich 0.0.0"),
    note.replace("# crucialy-rich", "## crucialy-rich"),
    `${note}\n# duplicate`,
    note.replace(
      "> 状态：发布候选，尚未创建 Git tag、npm 发布或 GitHub Release。",
      "> 状态：已发布。",
    ),
    note.replace("> 状态：", "状态："),
    `${note}\n> 状态：发布候选，尚未创建 Git tag、npm 发布或 GitHub Release。`,
    "```md\n# crucialy-rich 0.1.0 发布说明草稿\n> 状态：发布候选，尚未创建 Git tag、npm 发布或 GitHub Release。\n```",
  ])("rejects missing, stale or misleading candidate markers %#", (source) => {
    expect(runCandidateCheck("validateReleaseNote", candidate, source).status).toBe(1);
  });
});
