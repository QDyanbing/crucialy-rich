import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
  cp,
  symlink,
  lstat,
  realpath,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { resolve, dirname } from "node:path";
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
  const consumer = resolve(temporary, "consumer");
  await cp(resolve(root, "tests/fixtures/tarball-consumer"), consumer, {
    recursive: true,
  });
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
    const installed = resolve(consumer, "node_modules", "@crucialy-rich", name);
    for (const [path, content] of Object.entries(files)) {
      const target = resolve(installed, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, content);
    }
    assert.equal((await lstat(installed)).isSymbolicLink(), false);
    execFileSync(
      process.execPath,
      [resolve(root, "scripts/check-docs.mjs"), "--root", installed],
      {
        cwd: root,
        timeout: 30_000,
        stdio: "pipe",
        encoding: "utf8",
      },
    );
    console.log(
      `Tarball verified: ${packed.name}@${packed.version} (${Object.keys(files).length} files)`,
    );
  }
  const require = createRequire(resolve(root, "packages/react/package.json"));
  for (const name of [
    "react",
    "react-dom",
    "@types/react",
    "@types/react-dom",
    "marked",
    "parse5",
  ]) {
    const target = resolve(consumer, "node_modules", name);
    await mkdir(dirname(target), { recursive: true });
    const owner = ["react", "react-dom"].includes(name) ? "packages/react" : ".";
    await symlink(
      await realpath(resolve(root, owner, "node_modules", name)),
      target,
      "dir",
    );
  }
  const options = {
    cwd: consumer,
    timeout: 30_000,
    stdio: "pipe",
    encoding: "utf8",
    env: { ...process.env, NODE_PATH: "", NODE_OPTIONS: "" },
  };
  execFileSync(process.execPath, [resolve(consumer, "runtime.mjs")], options);
  execFileSync(
    process.execPath,
    [
      require.resolve("typescript/bin/tsc"),
      "--project",
      resolve(consumer, "tsconfig.json"),
      "--pretty",
      "false",
    ],
    options,
  );
  console.log("Tarball consumer verified: ESM, SSR and NodeNext declarations.");
} finally {
  await rm(temporary, { recursive: true, force: true });
}
