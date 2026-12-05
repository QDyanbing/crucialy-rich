import assert from "node:assert/strict";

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
