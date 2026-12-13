import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateChangelog } from "./changelog-checks.mjs";

const usage = "用法：node scripts/check-changelog.mjs [--file <文件> | --help]";
function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
    return;
  }
  if (
    args.length &&
    (args.length !== 2 || args[0] !== "--file" || !args[1] || args[1].startsWith("--"))
  )
    throw new Error(usage);
  const file = args.length
    ? resolve(args[1])
    : fileURLToPath(new URL("../CHANGELOG.md", import.meta.url));
  const source = readFileSync(file, "utf8");
  let report;
  try {
    report = validateChangelog(source);
  } catch (error) {
    console.error(`变更记录不合规：${file}\n${error.message}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `变更记录检查通过：${report.sections} 个版本章节，${report.entries} 条变更记录。`,
  );
}
try {
  main();
} catch (error) {
  console.error(`变更记录检查失败：${error.message}`);
  process.exitCode = 2;
}
