import assert from "node:assert/strict";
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
  rename,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { validatePackageImports } from "./package-imports.mjs";
import {
  readPackageArchive,
  validatePackageIdentity,
  validatePackageEntries,
  validatePackedDependencies,
  validatePackedSourceMap,
  validatePackedLegalFiles,
  validateReleaseAlignment,
  createConsumerDependencies,
  validateInstalledDependency,
  runVerificationStep,
  validateReactPeers,
  validateReactPeerInstallation,
} from "./package-artifacts.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = await mkdtemp(resolve(tmpdir(), "rich-tarballs-"));
try {
  const consumer = resolve(temporary, "consumer");
  await cp(resolve(root, "tests/fixtures/tarball-consumer"), consumer, {
    recursive: true,
  });
  const rootManifest = JSON.parse(
    await readFile(resolve(root, "package.json"), "utf8"),
  );
  const sources = await Promise.all(
    ["core", "react"].map(async (name) =>
      JSON.parse(
        await readFile(resolve(root, "packages", name, "package.json"), "utf8"),
      ),
    ),
  );
  validateReleaseAlignment(rootManifest, sources);
  const core = sources.find((manifest) => manifest.name === "@crucialy-rich/core");
  const packedManifests = [];
  const owners = new Map();
  const license = await readFile(resolve(root, "LICENSE"), "utf8");
  for (const name of ["core", "react"]) {
    const directory = resolve(root, "packages", name);
    const source = JSON.parse(
      await readFile(resolve(directory, "package.json"), "utf8"),
    );
    const destination = resolve(temporary, name);
    await mkdir(destination);
    runVerificationStep(
      `打包 ${source.name}`,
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
    // Check each owner before the shared consumer can supply another package's imports.
    for (const entry of [packed.main, packed.types]) {
      const path = entry.slice(2);
      const names = validatePackageImports(packed, path, files[path]);
      console.log(
        `Tarball imports verified: ${packed.name} ${path}: ${names.join(", ") || "(none)"}.`,
      );
    }
    const sourceMap = JSON.parse(files["dist/index.js.map"]);
    const mappingReport = validatePackedSourceMap(files["dist/index.js"], sourceMap);
    assert.throws(
      () =>
        validatePackedSourceMap(files["dist/index.js"], {
          ...sourceMap,
          mappings: "A",
        }),
      /至少包含一个原始映射/,
      `${source.name} 的空映射负向对照未阻断`,
    );
    console.log(
      `Source map verified: ${source.name} (${mappingReport.mappedSegments} mapped segments).`,
    );
    validatePackedLegalFiles(
      files,
      license,
      await readFile(resolve(directory, "README.md"), "utf8"),
    );
    packedManifests.push(packed);
    owners.set(packed.name, directory);
    const installed = resolve(consumer, "node_modules", "@crucialy-rich", name);
    for (const [path, content] of Object.entries(files)) {
      const target = resolve(installed, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, content);
    }
    assert.equal((await lstat(installed)).isSymbolicLink(), false);
    runVerificationStep(
      `包内文档 ${packed.name}`,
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
  const supplied = new Map();
  for (const request of createConsumerDependencies(packedManifests)) {
    const directory = await realpath(
      resolve(owners.get(request.owner), "node_modules", request.name),
    );
    const manifest = JSON.parse(
      await readFile(resolve(directory, "package.json"), "utf8"),
    );
    validateInstalledDependency(request, manifest);
    if (supplied.has(request.name)) {
      assert.equal(
        supplied.get(request.name).version,
        manifest.version,
        `单版本消费场景依赖冲突：${request.name}`,
      );
      continue;
    }
    const target = resolve(consumer, "node_modules", request.name);
    await mkdir(dirname(target), { recursive: true });
    await symlink(directory, target, "dir");
    supplied.set(request.name, { version: manifest.version, directory });
  }
  const peerRanges = validateReactPeers(
    packedManifests.find((manifest) => manifest.name === "@crucialy-rich/react"),
  );
  const installedPeers = await Promise.all(
    ["react", "react-dom"].map(async (name) => {
      const installed = supplied.get(name);
      assert.ok(installed, `消费场景缺少必需同伴：${name}`);
      return JSON.parse(
        await readFile(resolve(installed.directory, "package.json"), "utf8"),
      );
    }),
  );
  validateReactPeerInstallation(installedPeers[0], installedPeers[1], peerRanges);
  console.log(
    `Tarball peers verified: react@${installedPeers[0].version}, react-dom@${installedPeers[1].version}.`,
  );
  for (const name of ["@types/react", "@types/react-dom"]) {
    const target = resolve(consumer, "node_modules", name);
    await mkdir(dirname(target), { recursive: true });
    await symlink(await realpath(resolve(root, "node_modules", name)), target, "dir");
  }
  const options = {
    cwd: consumer,
    timeout: 30_000,
    stdio: "pipe",
    encoding: "utf8",
    env: { ...process.env, NODE_PATH: "", NODE_OPTIONS: "" },
  };
  runVerificationStep(
    "消费 ESM/SSR",
    process.execPath,
    [resolve(consumer, "runtime.mjs")],
    options,
  );
  for (const [owner, missing] of [
    ["@crucialy-rich/core", "parse5"],
    ["@crucialy-rich/core", "marked"],
    ["@crucialy-rich/react", "@crucialy-rich/core"],
    ["@crucialy-rich/react", "react"],
  ]) {
    // Move only the temporary entry, whether it is a directory or a dependency link.
    const installed = resolve(consumer, "node_modules", missing);
    const withheld = resolve(temporary, "withheld");
    await rename(installed, withheld);
    try {
      runVerificationStep(
        `缺依赖反例 ${owner} -> ${missing}`,
        process.execPath,
        [resolve(consumer, "missing-dependency.mjs"), owner, missing],
        options,
      );
    } finally {
      await rename(withheld, installed);
    }
    console.log(`Missing dependency verified: ${owner} -> ${missing}.`);
  }
  runVerificationStep(
    "恢复后消费",
    process.execPath,
    [resolve(consumer, "runtime.mjs")],
    options,
  );
  console.log(
    "Tarball negative controls verified: missing dependencies and no dev fallback.",
  );
  for (const config of ["tsconfig.json", "tsconfig.bundler.json"]) {
    runVerificationStep(
      `声明消费 ${config}`,
      process.execPath,
      [
        require.resolve("typescript/bin/tsc"),
        "--project",
        resolve(consumer, config),
        "--pretty",
        "false",
      ],
      options,
    );
  }
  console.log(
    "Tarball consumer verified: ESM, SSR, NodeNext and Bundler declarations.",
  );
} finally {
  await rm(temporary, { recursive: true, force: true });
}
