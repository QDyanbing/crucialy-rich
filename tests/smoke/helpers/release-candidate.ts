import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const moduleUrl = new URL("../../../scripts/release-candidate.mjs", import.meta.url);
export const rootManifest = JSON.parse(
  readFileSync(new URL("../../../package.json", import.meta.url), "utf8"),
);
export const publicManifests = ["core", "react"].map((name) =>
  JSON.parse(
    readFileSync(
      new URL(`../../../packages/${name}/package.json`, import.meta.url),
      "utf8",
    ),
  ),
);
export const candidate = { version: "0.1.0", nodeRange: ">=22.14.0 <23" };

export function runCandidateCheck(method: string, ...args: unknown[]) {
  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import { readFileSync } from "node:fs";
    const checks = await import(${JSON.stringify(moduleUrl.href)});
    const { method, args } = JSON.parse(readFileSync(0, "utf8"));
    try { const report = checks[method](...args); if (report !== undefined) console.log(JSON.stringify(report)); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
  `,
    ],
    { input: JSON.stringify({ method, args }), encoding: "utf8", timeout: 10_000 },
  );
}
