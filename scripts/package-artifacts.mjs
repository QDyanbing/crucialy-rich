import assert from "node:assert/strict";

export const requiredPackageFiles = [
  "package.json",
  "README.md",
  "LICENSE",
  "dist/index.js",
  "dist/index.js.map",
  "dist/index.d.ts",
];

export function validateArchiveEntries(entries) {
  const seen = new Set();
  let bytes = 0;
  for (const entry of entries) {
    if (
      entry.type === "Directory" &&
      ["package/", "package/dist/"].includes(entry.path)
    )
      continue;
    assert.equal(entry.type, "File", "归档只能包含普通文件");
    assert.ok(entry.path.startsWith("package/"), "归档必须使用 package 前缀");
    const path = entry.path.slice("package/".length);
    assert.ok(requiredPackageFiles.includes(path), `归档出现非发布文件：${entry.path}`);
    assert.ok(!seen.has(path), `归档路径重复：${path}`);
    assert.ok(
      Number.isSafeInteger(entry.size) &&
        entry.size >= 0 &&
        entry.size <= 8 * 1024 * 1024,
      "单文件大小超过验收预算",
    );
    bytes += entry.size;
    seen.add(path);
  }
  assert.ok(bytes <= 32 * 1024 * 1024, "归档总大小超过验收预算");
  for (const path of requiredPackageFiles)
    assert.ok(seen.has(path), `归档缺少文件：${path}`);
  return [...seen];
}

export function validatePackageIdentity(source, packed) {
  assert.match(source.name, /^@crucialy-rich\/(core|react)$/);
  assert.match(source.version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  for (const field of ["name", "version", "license", "type"]) {
    assert.equal(packed[field], source[field], `打包元信息不一致：${field}`);
  }
  assert.equal(packed.private, undefined, "公开包不能标记 private");
  assert.equal(packed.type, "module", "公开包必须为 ESM");
  assert.equal(packed.license, "MIT", "公开包必须保留 MIT 协议");
  assert.equal(packed.sideEffects, false, "公开包必须保留 sideEffects: false");
  assert.equal(packed.publishConfig?.access, "public", "公开包必须声明 public access");
}

export function validatePackageEntries(manifest, files) {
  const root = manifest.exports?.["."];
  assert.deepEqual(
    Object.keys(manifest.exports ?? {}).sort(),
    [".", "./package.json"],
    "公开 exports 范围发生变化",
  );
  assert.equal(Object.keys(root ?? {})[0], "types", "types 条件必须优先");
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
    const expected = { ...source[section] };
    if (expected["@crucialy-rich/core"] === "workspace:^") {
      expected["@crucialy-rich/core"] = `^${coreVersion}`;
    }
    for (const [name, version] of Object.entries(packed[section] ?? {})) {
      assert.equal(typeof version, "string");
      assert.ok(
        !/^(workspace:|file:|link:|portal:|\.\.?\/|\/)/.test(version),
        `发布依赖仍为本地路径：${name}`,
      );
    }
    assert.deepEqual(
      packed[section] ?? {},
      expected,
      `${section} 与预期发布依赖不一致`,
    );
  }
}
