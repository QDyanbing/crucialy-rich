import { spawnSync } from "node:child_process";
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export function invokeReleaseCheck(args: string[], cwd?: string) {
  return spawnSync(
    process.execPath,
    [
      fileURLToPath(new URL("../../../scripts/check-release.mjs", import.meta.url)),
      ...args,
    ],
    {
      encoding: "utf8",
      timeout: 10_000,
      ...(cwd ? { cwd } : {}),
    },
  );
}

export function createCandidateFixture() {
  const root = mkdtempSync(join(tmpdir(), "rich release fixture-"));
  const files = [
    "package.json",
    "packages/core/package.json",
    "packages/react/package.json",
    "packages/core/README.md",
    "packages/react/README.md",
    "SECURITY.md",
    "docs/release-notes/0.1.0.md",
  ];
  const write = (path: string, source: string) => {
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, source);
  };
  for (const path of files)
    write(path, readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));
  return {
    root,
    files,
    write,
    read: (path: string) => readFileSync(join(root, path), "utf8"),
    run: () => invokeReleaseCheck(["--root", root]),
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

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
export const candidate = {
  version: "0.1.0",
  nodeRange: ">=22.14.0 <23",
  peers: { react: ">=18 <20", "react-dom": ">=18 <20" },
};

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
