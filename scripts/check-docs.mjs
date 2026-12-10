import { readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { marked } from "marked";
import GithubSlugger from "github-slugger";
import { parseFragment } from "parse5";

function main() {
  const args = process.argv.slice(2);
  const usage = "用法：node scripts/check-docs.mjs [--root <目录>]";
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
    return;
  }
  if (
    args.length &&
    (args.length !== 2 || args[0] !== "--root" || !args[1] || args[1].startsWith("--"))
  ) {
    throw new Error(usage);
  }
  const root = realpathSync(
    resolve(args[1] ?? fileURLToPath(new URL("../", import.meta.url))),
  );
  if (!statSync(root).isDirectory()) throw new Error("文档根目录必须是目录。");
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
      if (entry.isDirectory() && !excluded.has(entry.name))
        return collectDocuments(path);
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

  function visitElements(node, visit) {
    if (node.tagName) visit(node);
    for (const child of node.childNodes ?? []) visitElements(child, visit);
  }

  const anchorCache = new Map();
  function readAnchors(path) {
    if (anchorCache.has(path)) return anchorCache.get(path);
    const anchors = new Set();
    const slugger = new GithubSlugger();
    const source = readFileSync(path, "utf8");
    marked.walkTokens(marked.lexer(source), (token) => {
      if (token.type === "heading") {
        anchors.add(
          slugger.slug(
            textContent(parseFragment(marked.Parser.parseInline(token.tokens))),
          ),
        );
      }
    });
    visitElements(parseFragment(marked.parse(source)), (node) => {
      for (const attr of node.attrs) {
        if (attr.name === "id" || (node.tagName === "a" && attr.name === "name")) {
          anchors.add(attr.value);
        }
      }
    });
    anchorCache.set(path, anchors);
    return anchors;
  }

  const files = collectDocuments(root).sort();
  if (!files.length) throw new Error("未找到 Markdown 文档，拒绝空检查。");
  const failures = [];
  let links = 0;
  function normalizeHref(value) {
    // URL input strips boundary C0/space and embedded ASCII tabs/newlines, not Unicode spaces.
    let start = 0;
    let end = value.length;
    while (start < end && value.charCodeAt(start) <= 0x20) start += 1;
    while (end > start && value.charCodeAt(end - 1) <= 0x20) end -= 1;
    return value.slice(start, end).replace(/[\t\r\n]/g, "");
  }
  function checkLink(file, href) {
    const reference = normalizeHref(href);
    if (/^[a-z][a-z\d+.-]*:/i.test(reference) || reference.startsWith("//")) return;
    links += 1;
    let target;
    let fragment;
    try {
      const rootRelative = reference.startsWith("/");
      const url = new URL(
        rootRelative ? `.${reference}` : reference,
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
  }

  for (const file of files) {
    marked.walkTokens(marked.lexer(readFileSync(file, "utf8")), (token) => {
      if (token.type === "link" || token.type === "image") checkLink(file, token.href);
      if (token.type === "html") {
        visitElements(parseFragment(token.text), (node) => {
          const attribute =
            node.tagName === "a" ? "href" : node.tagName === "img" ? "src" : undefined;
          const link = node.attrs.find((attr) => attr.name === attribute);
          if (link) checkLink(file, link.value);
        });
      }
    });
  }

  if (failures.length) {
    console.error(failures.join("\n"));
    process.exitCode = 1;
  } else {
    console.log(
      `文档检查通过：${files.length} 个 Markdown 文件，${links} 个本地链接。`,
    );
  }
}

try {
  main();
} catch (error) {
  console.error(
    `文档检查失败：${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 2;
}
