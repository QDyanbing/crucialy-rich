import { describe, expect, it } from "vitest";
import { runChangelogCheck, validChangelog } from "./helpers/changelog-checks";

const release = (version: string) =>
  `\n## ${version} - 2026-12-13\n\n### 修复\n\n- 历史记录。\n`;
describe("changelog historical versions", () => {
  it("uses semver ordering rather than lexical sorting", () => {
    expect(
      runChangelogCheck(validChangelog + release("0.10.0") + release("0.9.0")).status,
    ).toBe(0);
  });
  it.each([
    "v0.1.0",
    "01.0.0",
    "0.1",
    "0.1.0-rc.1",
    "0.1.0+build",
    "invalid",
    "[0.1.0]",
  ])("rejects unsupported historical version labels %s", (version) => {
    expect(runChangelogCheck(validChangelog + release(version)).status).toBe(1);
  });
  it("rejects a repeated historical version", () => {
    const result = runChangelogCheck(
      validChangelog + release("0.1.0") + release("0.1.0"),
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("历史版本重复");
  });
  it("rejects ascending historical versions", () => {
    expect(
      runChangelogCheck(validChangelog + release("0.1.0") + release("0.2.0")).status,
    ).toBe(1);
  });
  it("allows the same category name in separate release chapters", () => {
    expect(
      runChangelogCheck(validChangelog + release("0.2.0") + release("0.1.0")).status,
    ).toBe(0);
  });
});
