import { fileURLToPath } from "node:url";
import { cleanWorkspace } from "./clean-workspace.mjs";

const args = process.argv.slice(2);
if (args.length > 1 || args.some((arg) => arg !== "--dry-run")) {
  throw new Error("用法：pnpm clean [--dry-run]");
}
const dryRun = args.includes("--dry-run");
const plan = await cleanWorkspace(fileURLToPath(new URL("../", import.meta.url)), {
  dryRun,
});
if (dryRun) {
  for (const entry of plan.entries)
    console.log(`${entry.exists ? "将清理" : "不存在"}：${entry.path}`);
  console.log("预览完成，未删除任何文件。");
}
