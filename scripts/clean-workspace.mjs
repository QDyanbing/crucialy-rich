import { lstat, realpath, rm } from "node:fs/promises";
import { resolve } from "node:path";

export const generatedPaths = Object.freeze([
  "apps/demo/dist",
  "apps/demo/dist-types",
  "coverage",
  "packages/core/dist",
  "packages/react/dist",
  "playwright-report",
  "test-results",
]);

async function inspectTarget(root, path) {
  const absolutePath = resolve(root, path);
  try {
    let parent = root;
    for (const part of path.split("/").slice(0, -1)) {
      parent = resolve(parent, part);
      const info = await lstat(parent);
      if (info.isSymbolicLink()) {
        throw new Error(`拒绝清理 ${path}：父路径是符号链接 ${parent}`);
      }
      if (!info.isDirectory())
        throw new Error(`拒绝清理 ${path}：父路径不是目录 ${parent}`);
    }
    const info = await lstat(absolutePath);
    if (info.isSymbolicLink()) throw new Error(`拒绝清理 ${path}：目标是符号链接`);
    if (!info.isDirectory()) throw new Error(`拒绝清理 ${path}：目标不是目录`);
    return { path, absolutePath, exists: true };
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return { path, absolutePath, exists: false };
  }
}

export async function createCleanPlan(directory) {
  const root = await realpath(directory);
  const entries = [];
  for (const path of generatedPaths) entries.push(await inspectTarget(root, path));
  return { root, entries };
}

export async function cleanWorkspace(directory, { dryRun = false } = {}) {
  const plan = await createCleanPlan(directory);
  if (dryRun) return plan;
  await Promise.all(
    plan.entries.map(({ absolutePath }) =>
      rm(absolutePath, {
        force: true,
        recursive: true,
      }),
    ),
  );
  return plan;
}
