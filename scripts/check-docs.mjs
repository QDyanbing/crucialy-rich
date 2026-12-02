import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const root = resolve(process.argv[2] ?? fileURLToPath(new URL("../", import.meta.url)));
const excluded = new Set([
  ".git",
  "node_modules",
  "dist",
  "dist-types",
  "coverage",
  "playwright-report",
  "test-results",
]);

function collectDocuments(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory() && !excluded.has(entry.name)) return collectDocuments(path);
    return entry.isFile() && /\.md$/i.test(entry.name) ? [path] : [];
  });
}

const files = collectDocuments(root).sort();
const failures = [];
let links = 0;
for (const file of files) {
  marked.walkTokens(marked.lexer(readFileSync(file, "utf8")), (token) => {
    if (token.type !== "link" && token.type !== "image") return;
    const href = token.href;
    if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith("//")) return;
    links += 1;
    const pathname = href.split(/[?#]/)[0];
    const target = pathname ? resolve(dirname(file), pathname) : file;
    try {
      statSync(target);
    } catch {
      failures.push(`${relative(root, file)}: ${href} -> 目标不存在`);
    }
  });
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`文档检查通过：${files.length} 个 Markdown 文件，${links} 个本地链接。`);
}
