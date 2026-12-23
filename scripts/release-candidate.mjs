import assert from "node:assert/strict";
import { parse, valid, validRange } from "semver";
import { validateReleaseAlignment, validateReactPeers } from "./package-artifacts.mjs";
import { marked } from "marked";
import { parseFragment } from "parse5";

function textContent(node) {
  if (["script", "style", "template"].includes(node.tagName)) return "";
  if (node.nodeName === "#text") return node.value;
  return (node.childNodes ?? []).map(textContent).join("");
}

function cellText(cell) {
  return textContent(parseFragment(marked.Parser.parseInline(cell.tokens))).trim();
}

export function validateSecurityCandidate(candidate, source) {
  const tokens = markdownTokens(source, "安全策略");
  const tables = tokens.filter(
    (token) =>
      token.type === "table" &&
      token.header.length === 2 &&
      cellText(token.header[0]) === "版本" &&
      cellText(token.header[1]) === "状态",
  );
  assert.equal(tables.length, 1, "安全策略必须有唯一的版本/状态表");
  const version = parse(candidate.version);
  assert.ok(version, "候选版本非法");
  const range = `${version.major}.${version.minor}.x`;
  const rows = tables[0].rows.filter((row) => cellText(row[0]) === range);
  assert.ok(
    rows.length === 1 && cellText(rows[0][1]) === "发布候选，未发布",
    `安全策略必须保留唯一的候选行：${range} / 发布候选，未发布`,
  );
}

function markdownTokens(source, context) {
  assert.ok(typeof source === "string" && source.trim(), `${context}不能为空`);
  return marked.lexer(source);
}

function validateTitle(tokens, expected, context) {
  const titles = tokens.filter(
    (token) => token.type === "heading" && token.depth === 1,
  );
  assert.ok(
    titles.length === 1 && titles[0].text === expected,
    `${context}一级标题与候选不一致：${expected}`,
  );
}

function validateInstallCommands(tokens, expected, context) {
  const indices = tokens.flatMap((token, index) =>
    token.type === "heading" && token.depth === 2 && token.text === "安装"
      ? [index]
      : [],
  );
  assert.equal(indices.length, 1, `${context}必须有唯一的二级安装章节`);
  const start = indices[0] + 1;
  let end = tokens.findIndex(
    (token, index) => index >= start && token.type === "heading" && token.depth <= 2,
  );
  if (end === -1) end = tokens.length;
  const blocks = tokens.slice(start, end).filter((token) => token.type === "code");
  assert.ok(
    blocks.length &&
      blocks.every((token) => ["sh", "shell", "bash"].includes(token.lang)),
    `${context}安装示例必须使用 shell 代码块`,
  );
  const commands = blocks.flatMap((token) =>
    token.text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#")),
  );
  assert.deepEqual(
    [...commands].sort(),
    [...expected].sort(),
    `${context}安装命令与候选不一致，应为：\n${expected.join("\n")}`,
  );
}

function reactPeerArguments(candidate) {
  return `'react@${candidate.peers.react}' 'react-dom@${candidate.peers["react-dom"]}'`;
}

export function validateReleaseNote(candidate, source) {
  const tokens = markdownTokens(source, "发布说明");
  validateTitle(tokens, `crucialy-rich ${candidate.version} 发布说明草稿`, "发布说明");
  const statuses = tokens.filter(
    (token) => token.type === "blockquote" && token.text.startsWith("状态："),
  );
  assert.ok(
    statuses.length === 1 &&
      statuses[0].text.trim() ===
        "状态：发布候选，尚未创建 Git tag、npm 发布或 GitHub Release。",
    "发布说明必须保留唯一的未发布候选状态声明",
  );
  validateInstallCommands(
    tokens,
    [
      `pnpm add @crucialy-rich/core@^${candidate.version}`,
      `pnpm add @crucialy-rich/react@^${candidate.version} ${reactPeerArguments(candidate)}`,
    ],
    "发布说明",
  );
}

export function validatePackageReadme(candidate, name, source) {
  assert.ok(["core", "react"].includes(name), "只检查 core/react 包 README");
  const context = `@crucialy-rich/${name} README`;
  const tokens = markdownTokens(source, context);
  validateTitle(tokens, `@crucialy-rich/${name}`, context);
  validateInstallCommands(
    tokens,
    [
      name === "core"
        ? `pnpm add @crucialy-rich/core@^${candidate.version}`
        : `pnpm add @crucialy-rich/react@^${candidate.version} @crucialy-rich/core@^${candidate.version} ${reactPeerArguments(candidate)}`,
    ],
    context,
  );
}

export function createReleaseCandidate(root, packages) {
  assert.equal(root?.name, "crucialy-rich", "候选根工程名称不一致");
  assert.equal(root.private, true, "候选根工程必须保持 private");
  assert.ok(
    typeof root.version === "string" &&
      /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/.test(root.version) &&
      valid(root.version) === root.version,
    "候选版本必须为完整稳定版本号",
  );
  assert.ok(
    typeof root.engines?.node === "string" &&
      root.engines.node.trim() &&
      validRange(root.engines.node),
    "候选 Node 范围非法",
  );
  assert.equal(root.license, "MIT", "候选协议必须为 MIT");
  assert.ok(Array.isArray(packages), "必须提供公开包清单");
  validateReleaseAlignment(root, packages);
  return {
    version: root.version,
    nodeRange: root.engines.node,
    peers: validateReactPeers(
      packages.find((manifest) => manifest.name === "@crucialy-rich/react"),
    ),
  };
}
