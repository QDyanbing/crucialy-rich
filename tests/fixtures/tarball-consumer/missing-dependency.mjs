import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const [owner, missing] = process.argv.slice(2);
const entry = fileURLToPath(import.meta.resolve(owner));
await assert.rejects(import(owner), (error) => {
  assert.equal(error.code, "ERR_MODULE_NOT_FOUND");
  assert.ok(error.message.includes(`'${missing}'`), error.message);
  assert.ok(error.message.includes(entry), error.message);
  return true;
});
