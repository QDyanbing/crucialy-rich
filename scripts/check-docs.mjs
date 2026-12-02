import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { marked } from "marked";
import GithubSlugger from "github-slugger";
import { parseFragment } from "parse5";

const root = realpathSync(
  resolve(process.argv[2] ?? fileURLToPath(new URL("../", import.meta.url))),
);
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

function isInsideRoot(path) {
  const pathFromRoot = relative(root, path);
  return (
    pathFromRoot !== ".." &&
    !pathFromRoot.startsWith(`..${sep}`) &&
    !isAbsolute(pathFromRoot)
  );
}

function textContent(node) {
  if (node.nodeName === "#text") return node.value;
  if (node.tagName === "img")
    return node.attrs.find((attr) => attr.name === "alt")?.value ?? "";
  return (node.childNodes ?? []).map(textContent).join("");
}

const anchorCache = new Map();
function readAnchors(path) {
  if (anchorCache.has(path)) return anchorCache.get(path);
  const anchors = new Set();
  const slugger = new GithubSlugger();
  marked.walkTokens(marked.lexer(readFileSync(path, "utf8")), (token) => {
    if (token.type === "heading") {
      anchors.add(
        slugger.slug(textContent(parseFragment(marked.parseInline(token.text)))),
      );
    }
  });
  anchorCache.set(path, anchors);
  return anchors;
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
    let target;
    let fragment;
    try {
      const rootRelative = href.startsWith("/");
      const url = new URL(
        rootRelative ? `.${href}` : href,
        pathToFileURL(rootRelative ? resolve(root, "README.md") : file),
      );
      target = fileURLToPath(url);
      fragment = decodeURIComponent(url.hash.slice(1));
    } catch {
      failures.push(`${relative(root, file)}: ${href} -> 链接编码或 URL 非法`);
      return;
    }
    if (!isInsideRoot(target)) {
      failures.push(`${relative(root, file)}: ${href} -> 链接超出文档根目录`);
      return;
    }
    try {
      const actualTarget = realpathSync(target);
      if (!isInsideRoot(actualTarget)) {
        failures.push(`${relative(root, file)}: ${href} -> 符号链接超出文档根目录`);
        return;
      }
      const stats = statSync(actualTarget);
      if (!stats.isFile() && !stats.isDirectory()) {
        failures.push(`${relative(root, file)}: ${href} -> 目标不是普通文件或目录`);
      } else if (
        fragment &&
        stats.isFile() &&
        /\.md$/i.test(actualTarget) &&
        !readAnchors(actualTarget).has(fragment)
      ) {
        failures.push(`${relative(root, file)}: ${href} -> Markdown 锚点不存在`);
      }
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
