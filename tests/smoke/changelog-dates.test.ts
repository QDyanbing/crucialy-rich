import { describe, expect, it } from "vitest";
import { runChangelogCheck, validChangelog } from "./helpers/changelog-checks";

const release = (version: string, date: string) =>
  `\n## ${version} - ${date}\n### 修复\n- 历史记录。\n`;
describe("changelog historical dates", () => {
  it.each([
    "2026-02-29",
    "1900-02-29",
    "2026-04-31",
    "2026-00-01",
    "2026-13-01",
    "2026-01-00",
    "2026-2-01",
  ])("rejects invalid calendar dates %s", (date) => {
    expect(runChangelogCheck(validChangelog + release("0.1.0", date)).status).toBe(1);
  });
  it.each(["2024-02-29", "2000-02-29"])("accepts real leap days %s", (date) => {
    expect(runChangelogCheck(validChangelog + release("0.1.0", date)).status).toBe(0);
  });
  it("rejects dates that contradict descending release order", () => {
    const result = runChangelogCheck(
      validChangelog + release("0.2.0", "2026-12-12") + release("0.1.0", "2026-12-13"),
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("日期必须从新到旧");
  });
  it("permits multiple distinct versions on the same day", () => {
    expect(
      runChangelogCheck(
        validChangelog +
          release("0.2.0", "2026-12-13") +
          release("0.1.0", "2026-12-13"),
      ).status,
    ).toBe(0);
  });
});
