import assert from "node:assert/strict";
import { marked } from "marked";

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
  return { sections: sections.length, entries: 0 };
}
