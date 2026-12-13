import { spawnSync } from "node:child_process";

const moduleUrl = new URL("../../../scripts/changelog-checks.mjs", import.meta.url);
export const validChangelog = "# 变更记录\n\n## 未发布\n\n### 修复\n\n- 修复内容。\n";

export function runChangelogCheck(source: unknown) {
  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import { readFileSync } from "node:fs";
    const { validateChangelog } = await import(${JSON.stringify(moduleUrl.href)});
    const { source } = JSON.parse(readFileSync(0, "utf8"));
    try { console.log(JSON.stringify(validateChangelog(source))); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
  `,
    ],
    { input: JSON.stringify({ source }), encoding: "utf8", timeout: 10_000 },
  );
}
