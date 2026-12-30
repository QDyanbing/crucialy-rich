import assert from "node:assert/strict";
import { decode, encode } from "@jridgewell/sourcemap-codec";

function textLines(source) {
  return source.split(/\r\n|[\n\r\u2028\u2029]/);
}

export function validatePackedSourceMap(bundle, map) {
  assert.ok(typeof bundle === "string" && bundle.trim(), "bundle 必须是非空字符串");
  assert.ok(
    map && typeof map === "object" && !Array.isArray(map),
    "source map 必须是对象",
  );
  assert.equal(
    map.sections,
    undefined,
    "当前归档只接受单层 source map，不接受 sections",
  );
  assert.ok(
    map.sourceRoot === undefined || map.sourceRoot === "",
    "当前归档不接受重定向 sourceRoot",
  );
  assert.match(
    bundle,
    /(?:^|[\r\n\u2028\u2029])\/\/# sourceMappingURL=index\.js\.map\s*$/,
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
  assert.ok(
    Array.isArray(map.names) && map.names.every((name) => typeof name === "string"),
    "source map names 必须为字符串数组",
  );
  assert.equal(typeof map.mappings, "string");
  assert.ok(map.mappings.length > 0, "source map 缺少 mappings");
  assert.ok(/^[A-Za-z\d+/,;]+$/.test(map.mappings), "mappings 含非法编码字符");
  const mappings = decode(map.mappings);
  const originalLines = map.sourcesContent.map(textLines);
  const generatedLines = textLines(bundle);
  assert.ok(mappings.length <= generatedLines.length, "生成映射行数超过 bundle");
  assert.ok(
    encode(mappings) === map.mappings,
    "mappings 必须符合当前编译器的规范 VLQ 编码与顺序",
  );
  let mappedSegments = 0;
  let unmappedSegments = 0;
  for (const [lineIndex, line] of mappings.entries()) {
    for (const segment of line) {
      assert.ok([1, 4, 5].includes(segment.length), "映射段只能包含 1、4 或 5 个字段");
      assert.ok(
        segment.every((value) => Number.isSafeInteger(value) && value >= 0),
        "映射字段必须是非负安全整数",
      );
      assert.ok(segment[0] <= generatedLines[lineIndex].length, "生成映射列越界");
      if (segment.length > 1) {
        mappedSegments += 1;
        assert.ok(segment[1] < map.sources.length, "映射 source 索引越界");
        const source = originalLines[segment[1]];
        assert.ok(segment[2] < source.length, "原始映射行越界");
        assert.ok(segment[3] <= source[segment[2]].length, "原始映射列越界");
        if (segment.length === 5)
          assert.ok(segment[4] < map.names.length, "映射 name 索引越界");
      } else {
        unmappedSegments += 1;
      }
    }
  }
  assert.ok(mappedSegments > 0, "source map 至少包含一个原始映射");
  return {
    sources: map.sources.length,
    names: map.names.length,
    mappedSegments,
    unmappedSegments,
  };
}
