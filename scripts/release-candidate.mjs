import assert from "node:assert/strict";
import { valid, validRange } from "semver";
import { validateReleaseAlignment } from "./package-artifacts.mjs";

export function createReleaseCandidate(root, packages) {
  assert.equal(root?.name, "crucialy-rich", "候选根工程名称不一致");
  assert.equal(root.private, true, "候选根工程必须保持 private");
  assert.ok(
    typeof root.version === "string" &&
      /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(root.version) &&
      valid(root.version) === root.version,
    "候选版本必须为完整稳定版本号",
  );
  assert.ok(
    typeof root.engines?.node === "string" && validRange(root.engines.node),
    "候选 Node 范围非法",
  );
  assert.equal(root.license, "MIT", "候选协议必须为 MIT");
  assert.ok(Array.isArray(packages), "必须提供公开包清单");
  validateReleaseAlignment(root, packages);
  return { version: root.version, nodeRange: root.engines.node };
}
