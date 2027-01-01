import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseCommitSha,
  planCommitEvent,
  listCommitIds,
  readCommitMessages,
  lintCommitMessages,
} from "./commit-checks.mjs";

const usage =
  "用法：node scripts/check-commits.mjs [--from <SHA> --to <SHA> | --event <JSON> --event-name <push|pull_request>] [--repository <目录>] [--fetch-missing]";
async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
    return;
  }
  const options = new Map();
  const allowed = new Set([
    "--from",
    "--to",
    "--repository",
    "--event",
    "--event-name",
  ]);
  for (let index = 0; index < args.length; ) {
    if (args[index] === "--fetch-missing") {
      assert.ok(!options.has("--fetch-missing"), usage);
      options.set("--fetch-missing", true);
      index += 1;
      continue;
    }
    const key = args[index],
      value = args[index + 1];
    assert.ok(
      allowed.has(key) && value && !value.startsWith("--") && !options.has(key),
      usage,
    );
    options.set(key, value);
    index += 2;
  }
  const repository = resolve(
    options.get("--repository") ?? fileURLToPath(new URL("../", import.meta.url)),
  );
  let plan;
  if (options.has("--from") || options.has("--to")) {
    assert.ok(
      options.has("--from") &&
        options.has("--to") &&
        !options.has("--event") &&
        !options.has("--event-name"),
      usage,
    );
    plan = {
      kind: "range",
      from: parseCommitSha(options.get("--from"), true),
      to: parseCommitSha(options.get("--to")),
      source: "local",
    };
  } else {
    const eventPath = options.get("--event") ?? process.env.GITHUB_EVENT_PATH;
    const eventName = options.get("--event-name") ?? process.env.GITHUB_EVENT_NAME;
    assert.ok(eventPath && eventName, `${usage}\n未提供事件或显式提交边界。`);
    plan = planCommitEvent(eventName, JSON.parse(readFileSync(eventPath, "utf8")));
  }
  if (plan.kind === "skip") {
    console.log(`跳过提交检查：${plan.reason}`);
    return;
  }
  const records = readCommitMessages(
    repository,
    listCommitIds(repository, plan, options.get("--fetch-missing") === true),
  );
  const reports = await lintCommitMessages(records);
  const failures = reports.filter((report) => !report.valid);
  const warningCount = reports.reduce(
    (count, report) => count + report.warnings.length,
    0,
  );
  for (const report of reports) {
    if (!report.errors.length && !report.warnings.length) continue;
    console.error(`${report.sha.slice(0, 12)} ${report.subject}`);
    for (const error of report.errors)
      console.error(`  ${error.name}: ${error.message}`);
    for (const warning of report.warnings)
      console.error(`  warning ${warning.name}: ${warning.message}`);
  }
  console.log(
    `提交信息检查：${reports.length} 个提交，${failures.length} 个失败，${warningCount} 个警告。`,
  );
  if (failures.length) process.exitCode = 1;
}
try {
  await main();
} catch (error) {
  console.error(`提交信息检查失败：${error.message}`);
  process.exitCode = 2;
}
