import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const moduleUrl = new URL("../../../scripts/commit-checks.mjs", import.meta.url);
const cli = new URL("../../../scripts/check-commits.mjs", import.meta.url);
export function invokeCommitCheck(
  args: string[],
  environment: Record<string, string> = {},
) {
  return spawnSync(process.execPath, [fileURLToPath(cli), ...args], {
    encoding: "utf8",
    timeout: 10_000,
    env: {
      ...process.env,
      GITHUB_EVENT_NAME: "",
      GITHUB_EVENT_PATH: "",
      ...environment,
    },
  });
}
export function runCommitCheck(method: string, ...args: unknown[]) {
  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import { readFileSync } from "node:fs";
    const checks = await import(${JSON.stringify(moduleUrl.href)});
    const { method, args } = JSON.parse(readFileSync(0, "utf8"));
    try { const result = await checks[method](...args); if (result !== undefined) console.log(JSON.stringify(result)); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
  `,
    ],
    { input: JSON.stringify({ method, args }), encoding: "utf8", timeout: 10_000 },
  );
}
