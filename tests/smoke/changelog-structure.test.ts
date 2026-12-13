import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runChangelogCheck, validChangelog } from "./helpers/changelog-checks";

describe("changelog document structure", () => {
  it("accepts the actual changelog and a minimal Chinese document", () => {
    expect(
      runChangelogCheck(
        readFileSync(new URL("../../CHANGELOG.md", import.meta.url), "utf8"),
      ).status,
    ).toBe(0);
    expect(runChangelogCheck(validChangelog).status).toBe(0);
  });
  it.each([
    undefined,
    "",
    "# Other\n\n## 未发布",
    "# 变更记录",
    `${validChangelog}\n# 变更记录`,
    `${validChangelog}\n## 未发布`,
    "# 变更记录\n## 0.1.0 - 2026-12-13\n## 未发布",
    "# 变更记录\n### 修复\n## 未发布",
  ])("rejects invalid top-level structure %j", (source) => {
    expect(runChangelogCheck(source).status).toBe(1);
  });
  it.each(["```md\n## 未发布\n```", "> ## 未发布", "- example\n\n  ## 未发布"])(
    "does not treat nested or literal headings as release chapters %s",
    (example) => {
      expect(runChangelogCheck(`# 变更记录\n\n${example}`).status).toBe(1);
    },
  );
});
