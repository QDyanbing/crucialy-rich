import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export function createCleanFixture() {
  const root = mkdtempSync(join(tmpdir(), "rich clean fixture-"));
  const scripts = join(root, "scripts");
  mkdirSync(scripts);
  for (const name of ["clean.mjs", "clean-workspace.mjs"]) {
    const source = fileURLToPath(new URL(`../../../scripts/${name}`, import.meta.url));
    if (existsSync(source)) cpSync(source, join(scripts, name));
  }
  return {
    root,
    write(path: string, content = "keep") {
      const target = join(root, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, content);
      return target;
    },
    run(args: string[] = [], cwd = root) {
      return spawnSync(process.execPath, [join(scripts, "clean.mjs"), ...args], {
        cwd,
        encoding: "utf8",
        timeout: 10_000,
      });
    },
    cleanup() {
      rmSync(root, { recursive: true, force: true });
    },
  };
}

export const cleanTargets = [
  "apps/demo/dist",
  "apps/demo/dist-types",
  "coverage",
  "packages/core/dist",
  "packages/react/dist",
  "playwright-report",
  "test-results",
];
