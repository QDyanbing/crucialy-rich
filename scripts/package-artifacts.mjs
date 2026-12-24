import assert from "node:assert/strict";
import { list } from "tar";
import { satisfies, valid, validRange } from "semver";
import { execFileSync } from "node:child_process";

export function runVerificationStep(label, command, args, options = {}) {
  try {
    return execFileSync(command, args, {
      ...options,
      timeout: options.timeout ?? 30_000,
      stdio: "pipe",
      encoding: "utf8",
    });
  } catch (error) {
    const detail = [error.stdout, error.stderr]
      .filter(Boolean)
      .map(String)
      .join("\n")
      .trim();
    throw new Error(
      `${label}失败（${error.code ?? error.signal ?? error.status ?? "unknown"}）\n${detail || error.message}`,
    );
  }
}

export const requiredPackageFiles = [
  "package.json",
  "README.md",
  "LICENSE",
  "dist/index.js",
  "dist/index.js.map",
  "dist/index.d.ts",
];

function packageFilePath(path) {
  assert.ok(path.startsWith("package/"), "归档必须使用 package 前缀");
  const local = path.slice("package/".length);
  return local.startsWith("./") ? local.slice(2) : local;
}

function validateArchiveHeader(entry, rawPaths) {
  assert.ok(rawPaths.size < 16, "归档条目数超过验收预算");
  assert.ok(!rawPaths.has(entry.path), `归档路径重复：${entry.path}`);
  rawPaths.add(entry.path);
  assert.ok(Number.isSafeInteger(entry.size) && entry.size >= 0, "归档条目大小非法");
  if (entry.type === "Directory") {
    assert.ok(
      ["package/", "package/dist/"].includes(entry.path),
      `归档出现非发布目录：${entry.path}`,
    );
    assert.equal(entry.size, 0, "目录条目必须为空");
    return null;
  }
  assert.equal(entry.type, "File", "归档只能包含普通文件");
  assert.ok(entry.size <= 8 * 1024 * 1024, "单文件大小超过验收预算");
  const path = packageFilePath(entry.path);
  assert.ok(requiredPackageFiles.includes(path), `归档出现非发布文件：${entry.path}`);
  return path;
}

export function validateArchiveEntries(entries) {
  assert.ok(entries.length <= 16, "归档条目数超过验收预算");
  const seen = new Map();
  const rawPaths = new Set();
  let bytes = 0;
  for (const entry of entries) {
    const path = validateArchiveHeader(entry, rawPaths);
    if (path === null) continue;
    const previous = seen.get(path);
    if (previous) {
      assert.notEqual(previous.path, entry.path, `归档路径重复：${path}`);
      assert.equal(previous.size, entry.size, `归档别名内容大小不一致：${path}`);
    }
    bytes += entry.size;
    seen.set(path, entry);
  }
  assert.ok(bytes <= 32 * 1024 * 1024, "归档总大小超过验收预算");
  for (const path of requiredPackageFiles)
    assert.ok(seen.has(path), `归档缺少文件：${path}`);
  return [...seen.keys()];
}

export function validatePackageIdentity(source, packed) {
  assert.match(source.name, /^@crucialy-rich\/(core|react)$/);
  assert.match(source.version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  for (const field of ["name", "version", "license", "type"]) {
    assert.equal(packed[field], source[field], `打包元信息不一致：${field}`);
  }
  assert.deepEqual(packed.engines, source.engines, "打包 engines 与源约束不一致");
  assert.equal(packed.private, undefined, "公开包不能标记 private");
  assert.equal(packed.type, "module", "公开包必须为 ESM");
  assert.equal(packed.license, "MIT", "公开包必须保留 MIT 协议");
  assert.equal(packed.sideEffects, false, "公开包必须保留 sideEffects: false");
  assert.equal(packed.publishConfig?.access, "public", "公开包必须声明 public access");
}

export function validateReleaseAlignment(root, manifests) {
  assert.deepEqual(
    manifests.map((manifest) => manifest.name).sort(),
    ["@crucialy-rich/core", "@crucialy-rich/react"],
    "必须验证且仅验证两个公开包",
  );
  for (const manifest of manifests) {
    assert.equal(
      manifest.version,
      root.version,
      `${manifest.name} 与发布候选版本不一致`,
    );
    assert.equal(
      manifest.engines?.node,
      root.engines?.node,
      `${manifest.name} 与根 Node 范围不一致`,
    );
    assert.equal(manifest.license, root.license, `${manifest.name} 与根协议不一致`);
  }
}

function readDependencySection(manifest, section) {
  assert.ok(
    manifest && typeof manifest === "object" && !Array.isArray(manifest),
    "依赖清单必须是对象",
  );
  const value = manifest[section];
  if (value === undefined) return {};
  assert.ok(
    value && typeof value === "object" && !Array.isArray(value),
    `${section} 必须是对象`,
  );
  return value;
}

function validateRegistryRange(range, name) {
  assert.ok(
    typeof range === "string" && range.trim(),
    `依赖范围必须是非空字符串：${name}`,
  );
  assert.ok(validRange(range), `消费验收仅支持 registry semver 范围：${name}`);
}

export function createConsumerDependencies(manifests) {
  const publicNames = new Set(["@crucialy-rich/core", "@crucialy-rich/react"]);
  const dependencies = [];
  for (const manifest of manifests) {
    for (const section of [
      "dependencies",
      "optionalDependencies",
      "peerDependencies",
    ]) {
      for (const [name, range] of Object.entries(
        readDependencySection(manifest, section),
      )) {
        if (publicNames.has(name)) continue;
        assert.match(
          name,
          /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/,
          "依赖名必须是安全的包名",
        );
        validateRegistryRange(range, name);
        dependencies.push({ name, range, owner: manifest.name, section });
      }
    }
  }
  return dependencies.sort(
    (left, right) =>
      left.name.localeCompare(right.name) ||
      left.owner.localeCompare(right.owner) ||
      left.section.localeCompare(right.section),
  );
}

export function validateInstalledDependency(request, installed) {
  assert.equal(installed.name, request.name, "消费依赖实际包名不一致");
  assert.ok(valid(installed.version), `消费依赖版本非法：${request.name}`);
  validateRegistryRange(request.range, request.name);
  assert.ok(
    satisfies(installed.version, request.range),
    `${request.owner} 的 ${request.name}@${installed.version} 不满足 ${request.range}`,
  );
}

export function validatePeerMetadata(manifest) {
  const peers = readDependencySection(manifest, "peerDependencies");
  const metadata = manifest.peerDependenciesMeta;
  if (metadata === undefined) return {};
  assert.ok(
    metadata && typeof metadata === "object" && !Array.isArray(metadata),
    "peerDependenciesMeta 必须是对象",
  );
  for (const [name, options] of Object.entries(metadata)) {
    assert.ok(Object.hasOwn(peers, name), `同伴元数据引用了未声明的 peer：${name}`);
    assert.ok(
      options && typeof options === "object" && !Array.isArray(options),
      `同伴元数据必须是对象：${name}`,
    );
    assert.ok(
      Object.keys(options).every((key) => key === "optional"),
      `不支持的同伴元数据字段：${name}`,
    );
    if (Object.hasOwn(options, "optional"))
      assert.equal(
        typeof options.optional,
        "boolean",
        `optional 必须是 boolean：${name}`,
      );
  }
  return metadata;
}

export function validateReactPeers(manifest) {
  assert.equal(
    manifest?.name,
    "@crucialy-rich/react",
    "React 同伴契约必须来自公开 React 包",
  );
  const ranges = {};
  const peers = readDependencySection(manifest, "peerDependencies");
  for (const name of ["react", "react-dom"]) {
    const range = peers[name];
    assert.ok(
      typeof range === "string" && range.trim() && validRange(range),
      `React 同伴范围必须为非空 registry semver：${name}`,
    );
    ranges[name] = range;
  }
  assert.equal(
    validRange(ranges.react),
    validRange(ranges["react-dom"]),
    "React 与 React DOM 必须声明相同的规范化支持范围",
  );
  const metadata = validatePeerMetadata(manifest);
  for (const name of ["react", "react-dom"])
    assert.notEqual(
      metadata[name]?.optional,
      true,
      `React 运行时同伴不能标记 optional：${name}`,
    );
  return ranges;
}

export function validateReactPeerInstallation(react, reactDom, ranges) {
  for (const [name, installed] of [
    ["react", react],
    ["react-dom", reactDom],
  ]) {
    assert.ok(installed, `消费场景缺少必需同伴：${name}`);
    validateInstalledDependency(
      { name, range: ranges[name], owner: "@crucialy-rich/react" },
      installed,
    );
  }
  const range = reactDom.peerDependencies?.react;
  assert.ok(
    typeof range === "string" && range.trim() && validRange(range),
    "已安装 React DOM 缺少有效的 React 同伴范围",
  );
  validateInstalledDependency({ name: "react", range, owner: "react-dom" }, react);
}

export function validatePackageEntries(manifest, files) {
  const root = manifest.exports?.["."];
  assert.deepEqual(
    Object.keys(manifest.exports ?? {}).sort(),
    [".", "./package.json"],
    "公开 exports 范围发生变化",
  );
  assert.deepEqual(
    Object.keys(root ?? {}),
    ["types", "import", "default"],
    "根 exports 条件及顺序必须为 types/import/default",
  );
  assert.equal(root?.import, manifest.main, "import 与 main 不一致");
  assert.equal(root?.default, manifest.main, "default 与 main 不一致");
  assert.equal(root?.types, manifest.types, "types 入口不一致");
  assert.equal(manifest.module, manifest.main, "module 与 main 不一致");
  assert.equal(manifest.exports["./package.json"], "./package.json");
  for (const path of [manifest.main, manifest.module, manifest.types]) {
    assert.equal(typeof path, "string", "入口必须是字符串");
    assert.ok(
      path.startsWith("./dist/") &&
        !/[\\%?#:]/.test(path) &&
        !path.split("/").includes(".."),
      "入口必须位于 dist 内",
    );
    assert.ok(files.includes(path.slice(2)), `归档缺少入口：${path}`);
  }
  assert.ok(manifest.main.endsWith(".js"), "运行时入口必须为 JS");
  assert.ok(manifest.types.endsWith(".d.ts"), "声明入口必须为 .d.ts");
}

export function validatePackedDependencies(source, packed, coreVersion) {
  for (const section of ["dependencies", "optionalDependencies", "peerDependencies"]) {
    const expected = { ...readDependencySection(source, section) };
    const actual = readDependencySection(packed, section);
    if (expected["@crucialy-rich/core"] === "workspace:^") {
      expected["@crucialy-rich/core"] = `^${coreVersion}`;
    }
    for (const [name, range] of Object.entries(expected))
      validateRegistryRange(range, name);
    for (const [name, version] of Object.entries(actual)) {
      assert.equal(typeof version, "string");
      assert.ok(
        !/^(workspace:|file:|link:|portal:|\.\.?\/|\/)/.test(version),
        `发布依赖仍为本地路径：${name}`,
      );
      validateRegistryRange(version, name);
    }
    assert.deepEqual(actual, expected, `${section} 与预期发布依赖不一致`);
  }
  assert.deepEqual(
    validatePeerMetadata(packed),
    validatePeerMetadata(source),
    "peerDependenciesMeta 与源声明不一致",
  );
  if (source.name === "@crucialy-rich/react") {
    validateReactPeers(source);
    validateReactPeers(packed);
  }
}

export function validatePackedSourceMap(bundle, map) {
  assert.match(
    bundle,
    /\/\/# sourceMappingURL=index\.js\.map\s*$/,
    "bundle 缺少归档 source map 引用",
  );
  assert.equal(map.version, 3, "source map 必须为 v3");
  if (map.file !== undefined) assert.equal(map.file, "index.js");
  assert.ok(
    Array.isArray(map.sources) && map.sources.length > 0,
    "source map 缺少 sources",
  );
  assert.ok(
    map.sources.every((source) => typeof source === "string" && source.length > 0),
  );
  assert.ok(Array.isArray(map.sourcesContent), "source map 必须内嵌源码");
  assert.equal(
    map.sourcesContent.length,
    map.sources.length,
    "sourcesContent 与 sources 数量不一致",
  );
  assert.ok(
    map.sourcesContent.every((source) => typeof source === "string"),
    "source map 内嵌源码不完整",
  );
  assert.equal(typeof map.mappings, "string");
  assert.ok(map.mappings.length > 0, "source map 缺少 mappings");
}

export function validatePackedLegalFiles(files, license, readme) {
  assert.ok(
    typeof license === "string" && license.includes("MIT License"),
    "源许可证缺少 MIT 标题",
  );
  assert.ok(license.includes("Permission is hereby granted"), "源许可证正文不完整");
  assert.equal(files.LICENSE, license, "打包许可证与仓库许可证不一致");
  assert.ok(
    typeof readme === "string" && readme.trim().length > 0,
    "源 README 不能为空",
  );
  assert.equal(files["README.md"], readme, "打包 README 与源文件不一致");
}

export async function readPackageArchive(file) {
  const entries = [];
  const rawPaths = new Set();
  const files = {};
  let bytes = 0;
  await list({
    file,
    strict: true,
    async onEntry(entry) {
      const path = validateArchiveHeader(entry, rawPaths);
      entries.push({ path: entry.path, type: entry.type, size: entry.size });
      if (path === null) return;
      bytes += entry.size;
      assert.ok(bytes <= 32 * 1024 * 1024, "归档内容超过验收预算");
      const content = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        await entry.bytes(),
      );
      if (Object.hasOwn(files, path))
        assert.equal(files[path], content, `归档别名内容不一致：${path}`);
      files[path] = content;
    },
  });
  validateArchiveEntries(entries);
  return files;
}
