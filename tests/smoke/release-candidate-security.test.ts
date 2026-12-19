import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { candidate, runCandidateCheck } from "./helpers/release-candidate";

const source = readFileSync(new URL("../../SECURITY.md", import.meta.url), "utf8");
describe("security policy candidate row", () => {
  it("accepts the current support table", () => {
    expect(
      runCandidateCheck("validateSecurityCandidate", candidate, source).status,
    ).toBe(0);
  });
  it.each([
    source.replace("0.1.x", "0.0.x"),
    source.replace("`0.1.x`", "<script>0.1.x</script>"),
    source.replace("`0.1.x`", "<style>0.1.x</style>"),
    source.replace("发布候选，未发布", "已发布"),
    `${source}\n| 版本 | 状态 |\n| --- | --- |\n| 0.1.x | 发布候选，未发布 |`,
    source.replace("| `0.1.x`", "| `0.1.x` | 发布候选，未发布 |\n| `0.1.x`"),
    source.replace("| 版本", "| Version"),
    `\x60\x60\x60md\n${source}\n\x60\x60\x60`,
  ])("rejects stale, misleading or ambiguous support tables %#", (text) => {
    expect(runCandidateCheck("validateSecurityCandidate", candidate, text).status).toBe(
      1,
    );
  });
  it("follows the candidate minor rather than a fixed 0.1.x range", () => {
    expect(
      runCandidateCheck(
        "validateSecurityCandidate",
        { ...candidate, version: "0.2.0" },
        source,
      ).status,
    ).toBe(1);
  });
});
