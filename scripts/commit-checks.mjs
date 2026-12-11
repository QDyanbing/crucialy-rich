import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import load from "@commitlint/load";
import lint from "@commitlint/lint";

const root = fileURLToPath(new URL("../", import.meta.url));

export function parseCommitSha(value, allowZero = false) {
  assert.ok(
    typeof value === "string" && /^(?:[a-f\d]{40}|[a-f\d]{64})$/i.test(value),
    "必须提供完整 Git 提交 SHA",
  );
  if (/^0+$/.test(value)) {
    assert.ok(allowZero, "提交 SHA 不能是零值");
    return null;
  }
  return value.toLowerCase();
}

export async function lintCommitMessages(records) {
  const config = await load(
    {},
    {
      cwd: root,
      file: fileURLToPath(new URL("../commitlint.config.cjs", import.meta.url)),
    },
  );
  assert.ok(Object.keys(config.rules).length > 0, "提交信息规则不能为空");
  const options = {
    parserOpts: config.parserPreset?.parserOpts,
    plugins: config.plugins,
    ignores: config.ignores,
    defaultIgnores: config.defaultIgnores !== false,
  };
  return Promise.all(
    records.map(async ({ sha, message }) => {
      const result = await lint(message, config.rules, options);
      return {
        sha,
        subject: message.split(/\r?\n/, 1)[0],
        valid: result.valid,
        errors: result.errors,
        warnings: result.warnings,
      };
    }),
  );
}
