import assert from "node:assert/strict";
import { marked } from "marked";
import { parseFragment } from "parse5";
import { gt, valid } from "semver";

function textContent(node) {
  if (["script", "style", "template"].includes(node.tagName)) return "";
  if (node.nodeName === "#text") return node.value;
  return (node.childNodes ?? []).map(textContent).join("");
}

const categoryNames = new Set([
  "新增",
  "变更",
  "弃用",
  "移除",
  "修复",
  "安全",
  "暂未包含",
]);

export function validateChangelog(source) {
  assert.ok(typeof source === "string" && source.trim(), "变更记录不能为空");
  const tokens = marked.lexer(source);
  const headings = tokens.filter((token) => token.type === "heading");
  const titles = headings.filter((token) => token.depth === 1);
  assert.ok(
    titles.length === 1 && titles[0].text === "变更记录",
    "必须有唯一的一级标题：变更记录",
  );
  assert.equal(headings[0], titles[0], "变更记录必须从一级标题开始");
  const sections = [];
  for (const token of tokens) {
    if (token.type === "heading" && token.depth === 2) {
      sections.push({ name: token.text, tokens: [] });
    } else if (sections.length) {
      sections.at(-1).tokens.push(token);
    } else if (token.type === "heading" && token.depth > 1) {
      throw new Error("版本章节前不能出现分类标题");
    }
  }
  assert.equal(
    sections.filter((section) => section.name === "未发布").length,
    1,
    "必须有唯一的未发布章节",
  );
  assert.equal(sections[0]?.name, "未发布", "未发布必须位于所有历史版本之前");
  const versions = new Set();
  let previousVersion;
  let previousDate;
  for (const section of sections.slice(1)) {
    const match = section.name.match(
      /^((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)) - (\d{4}-\d{2}-\d{2})$/,
    );
    assert.ok(
      match && valid(match[1]) === match[1],
      `历史版本标题必须为稳定版本号 - YYYY-MM-DD：${section.name}`,
    );
    const version = match[1];
    const date = match[2];
    const timestamp = new Date(`${date}T00:00:00.000Z`);
    assert.ok(
      Number.isFinite(timestamp.getTime()) &&
        timestamp.toISOString().slice(0, 10) === date,
      `历史版本日期非法：${date}`,
    );
    assert.ok(!previousDate || previousDate >= date, "历史版本日期必须从新到旧排列");
    assert.ok(!versions.has(version), `历史版本重复：${version}`);
    assert.ok(
      !previousVersion || gt(previousVersion, version),
      "历史版本必须按 semver 从新到旧排列",
    );
    versions.add(version);
    previousVersion = version;
    previousDate = date;
  }
  let entries = 0;
  for (const section of sections) {
    const categories = new Set();
    const groups = [];
    for (const token of section.tokens) {
      if (token.type !== "heading") {
        if (groups.length) groups.at(-1).tokens.push(token);
        else assert.notEqual(token.type, "list", `${section.name}：条目必须归入分类`);
        continue;
      }
      assert.equal(token.depth, 3, `${section.name}：分类标题必须为三级`);
      assert.ok(
        categoryNames.has(token.text),
        `${section.name}：未知分类 ${token.text}`,
      );
      assert.ok(!categories.has(token.text), `${section.name}：分类重复 ${token.text}`);
      categories.add(token.text);
      groups.push({ name: token.text, tokens: [] });
    }
    const emptyUnreleased =
      section.name === "未发布" &&
      sections.length > 1 &&
      section.tokens.every((token) => token.type === "space");
    assert.ok(categories.size || emptyUnreleased, `${section.name}：缺少变更分类`);
    for (const group of groups) {
      const items = group.tokens
        .filter((token) => token.type === "list")
        .flatMap((token) => token.items);
      assert.ok(items.length, `${section.name}/${group.name}：分类缺少列表条目`);
      for (const item of items) {
        assert.ok(
          textContent(parseFragment(marked.parser(item.tokens))).trim(),
          `${section.name}/${group.name}：条目不能为空或仅有占位标记`,
        );
      }
      entries += items.length;
    }
  }
  return { sections: sections.length, entries };
}
