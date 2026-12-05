import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  readPackageArchive,
  validatePackageIdentity,
  validatePackageEntries,
  validatePackedDependencies,
  validatePackedSourceMap,
  validatePackedLegalFiles,
} from "./package-artifacts.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = await mkdtemp(resolve(tmpdir(), "rich-tarballs-"));
try {
  const core = JSON.parse(
    await readFile(resolve(root, "packages/core/package.json"), "utf8"),
  );
  const license = await readFile(resolve(root, "LICENSE"), "utf8");
  for (const name of ["core", "react"]) {
    const directory = resolve(root, "packages", name);
    const source = JSON.parse(
      await readFile(resolve(directory, "package.json"), "utf8"),
    );
    const destination = resolve(temporary, name);
    await mkdir(destination);
    execFileSync(
      "pnpm",
      ["--dir", directory, "pack", "--pack-destination", destination],
      {
        cwd: root,
        timeout: 120_000,
        stdio: "pipe",
        env: { ...process.env, npm_config_ignore_scripts: "true" },
      },
    );
    const archives = (await readdir(destination)).filter((file) =>
      file.endsWith(".tgz"),
    );
    assert.equal(archives.length, 1, "每个公开包必须生成一个 tarball");
    const files = await readPackageArchive(resolve(destination, archives[0]));
    const packed = JSON.parse(files["package.json"]);
    validatePackageIdentity(source, packed);
    validatePackageEntries(packed, Object.keys(files));
    validatePackedDependencies(source, packed, core.version);
    validatePackedSourceMap(
      files["dist/index.js"],
      JSON.parse(files["dist/index.js.map"]),
    );
    validatePackedLegalFiles(
      files,
      license,
      await readFile(resolve(directory, "README.md"), "utf8"),
    );
    console.log(
      `Tarball verified: ${packed.name}@${packed.version} (${Object.keys(files).length} files)`,
    );
  }
} finally {
  await rm(temporary, { recursive: true, force: true });
}
