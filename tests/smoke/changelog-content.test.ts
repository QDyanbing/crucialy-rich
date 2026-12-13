import { describe, expect, it } from "vitest";
import { runChangelogCheck, validChangelog } from "./helpers/changelog-checks";

describe("changelog entry content", () => {
  it.each([
    "",
    "only a paragraph",
    "```md\n- example\n```",
    "> - quoted example",
    "- ",
    "- <!-- placeholder -->",
    "- <script>placeholder</script>",
  ])("rejects an empty or non-entry category %j", (body) => {
    expect(runChangelogCheck(`# 变更记录\n## 未发布\n### 修复\n${body}`).status).toBe(
      1,
    );
  });
  it("rejects entries placed before a category", () => {
    const result = runChangelogCheck(
      validChangelog.replace("### 修复", "- unclassified\n\n### 修复"),
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("条目必须归入分类");
  });
  it("counts top-level entries once while retaining rich and nested content", () => {
    const source = `${validChangelog}\n- **新增** [链接](https://example.invalid/) 和 \x60code\x60\n  - 嵌套说明\n`;
    const result = runChangelogCheck(source);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).entries).toBe(2);
  });
  it("allows an empty unreleased placeholder above a non-empty historical version", () => {
    const source = validChangelog.replace(
      "## 未发布",
      "## 未发布\n\n## 0.1.0 - 2026-12-13",
    );
    expect(runChangelogCheck(source).status).toBe(0);
  });
});
