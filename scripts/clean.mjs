import { fileURLToPath } from "node:url";
import { cleanWorkspace } from "./clean-workspace.mjs";

const usage = "用法：pnpm clean [--dry-run | --help]";

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
    console.log("仅清理固定生成目录；--dry-run 只预览，符号链接或非目录会使检查失败。");
    return;
  }
  if (args.length > 1 || args.some((arg) => arg !== "--dry-run"))
    throw new Error(usage);
  const dryRun = args.includes("--dry-run");
  const plan = await cleanWorkspace(fileURLToPath(new URL("../", import.meta.url)), {
    dryRun,
    onRemoved: (path) => console.log(`已清理：${path}`),
  });
  if (dryRun) {
    for (const entry of plan.entries)
      console.log(`${entry.exists ? "将清理" : "不存在"}：${entry.path}`);
    console.log("预览完成，未删除任何文件。");
  } else {
    console.log(`清理完成：${plan.removed.length} 个目录。`);
  }
}

try {
  await main();
} catch (error) {
  console.error(`清理失败：${error.message}`);
  process.exitCode = 1;
}
