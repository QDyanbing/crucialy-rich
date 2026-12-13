import { describe, expect, it } from "vitest";
import { runChangelogCheck, validChangelog } from "./helpers/changelog-checks";

describe("changelog category boundaries", () => {
  it.each(["新增", "变更", "弃用", "移除", "修复", "安全", "暂未包含"])(
    "accepts the Chinese category %s",
    (category) => {
      expect(
        runChangelogCheck(validChangelog.replace("### 修复", `### ${category}`)).status,
      ).toBe(0);
    },
  );
  it.each([
    ["## 未发布\n", "缺少变更分类"],
    ["## 未发布\n### 修复\n- 一项\n### 修复\n- 另一项", "分类重复"],
    ["## 未发布\n### 拼错分类\n- 一项", "未知分类"],
    ["## 未发布\n#### 修复\n- 一项", "分类标题必须为三级"],
  ])("rejects malformed categories %s", (body, message) => {
    const result = runChangelogCheck(`# 变更记录\n${body}`);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(message);
  });
  it("does not confuse repeated sample headings inside code with duplicate categories", () => {
    expect(
      runChangelogCheck(`${validChangelog}\n\x60\x60\x60md\n### 修复\n\x60\x60\x60`)
        .status,
    ).toBe(0);
  });
});
