import assert from "node:assert/strict";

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
