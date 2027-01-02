import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

export function packageManifest(name = "core") {
  return JSON.parse(
    readFileSync(
      new URL(`../../../packages/${name}/package.json`, import.meta.url),
      "utf8",
    ),
  );
}

export function archiveEntries() {
  return [
    "package.json",
    "README.md",
    "LICENSE",
    "dist/index.js",
    "dist/index.js.map",
    "dist/index.d.ts",
  ].map((path) => ({ path: `package/${path}`, type: "File", size: 1 }));
}

export function runPackageCheck(method: string, ...args: unknown[]) {
  return runModuleCheck("package-artifacts", method, args);
}

export function runImportCheck(method: string, ...args: unknown[]) {
  return runModuleCheck("package-imports", method, args);
}

function runModuleCheck(moduleName: string, method: string, args: unknown[]) {
  const moduleUrl = new URL(`../../../scripts/${moduleName}.mjs`, import.meta.url);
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
    { input: JSON.stringify({ method, args }), encoding: "utf8", timeout: 5_000 },
  );
}
