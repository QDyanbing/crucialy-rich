import assert from "node:assert/strict";

await assert.rejects(import("@crucialy-rich/core"), (error) => {
  assert.equal(error.code, "ERR_MODULE_NOT_FOUND");
  assert.match(error.message, /parse5/);
  return true;
});
