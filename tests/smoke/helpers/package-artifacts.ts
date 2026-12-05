import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const moduleUrl = new URL("../../../scripts/package-artifacts.mjs", import.meta.url);

export function packageManifest(name = "core") {
  return JSON.parse(
    readFileSync(
      new URL(`../../../packages/${name}/package.json`, import.meta.url),
      "utf8",
    ),
  );
}

export function runPackageCheck(method: string, ...args: unknown[]) {
  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import { readFileSync } from "node:fs";
    const checks = await import(${JSON.stringify(moduleUrl.href)});
    const { method, args } = JSON.parse(readFileSync(0, "utf8"));
    try { await checks[method](...args); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
  `,
    ],
    { input: JSON.stringify({ method, args }), encoding: "utf8", timeout: 5_000 },
  );
}
