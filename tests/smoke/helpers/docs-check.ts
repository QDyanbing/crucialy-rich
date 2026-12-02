import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(
  new URL("../../../scripts/check-docs.mjs", import.meta.url),
);

export function invokeDocsCheck(args: string[], cwd?: string) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: "utf8",
    timeout: 5_000,
    ...(cwd ? { cwd } : {}),
  });
}

export function runDocsCheck(
  files: Record<string, string>,
  setup?: (root: string) => void,
) {
  const root = mkdtempSync(join(tmpdir(), "rich-docs-"));
  try {
    for (const [path, contents] of Object.entries(files)) {
      const target = join(root, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, contents);
    }
    setup?.(root);
    return invokeDocsCheck(["--root", root]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
