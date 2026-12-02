import { describe, expect, it } from "vitest";
import { runDocsCheck } from "./helpers/docs-check";

describe("GitHub-style Markdown heading anchors", () => {
  it("resolves reference-style links in headings before generating the slug", () => {
    const result = runDocsCheck({
      "README.md": "# [API][guide]\n\n[guide]: guide.md\n\n[标题](#api)",
      "guide.md": "# 接口",
    });
    expect(result.status).toBe(0);
  });

  it("uses image alt text and decodes entities in heading labels", () => {
    const result = runDocsCheck({
      "README.md": "# ![图片](asset.png) &amp; **API**\n\n[标题](#图片--api)",
      "asset.png": "fixture",
    });
    expect(result.status).toBe(0);
  });

  it("supports Chinese, percent-encoded fragments and local self links", () => {
    const result = runDocsCheck({
      "README.md":
        "# 中文 标题\n\n[原文](#中文-标题) [编码](#%E4%B8%AD%E6%96%87-%E6%A0%87%E9%A2%98) [跨文件](guide.md#接口)",
      "guide.md": "接口\n====\n",
    });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
  });

  it("numbers duplicate headings without colliding with explicit suffixes", () => {
    const result = runDocsCheck({
      "README.md":
        "# Same\n# Same\n# Same-1\n# Same\n\n[a](#same) [b](#same-1) [c](#same-1-1) [d](#same-2)",
    });
    expect(result.status).toBe(0);
  });

  it("uses visible inline text rather than link destinations or formatting syntax", () => {
    const result = runDocsCheck({
      "README.md":
        "# **Hello** `Core` [API](guide.md) &amp; <em>中文</em>\n\n[标题](#hello-core-api--中文)",
      "guide.md": "# API",
    });
    expect(result.status).toBe(0);
  });

  it("does not turn fenced-code headings into real anchors", () => {
    const result = runDocsCheck({
      "README.md": "```md\n# Example\n```\n\n[不存在](#example)",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Markdown 锚点不存在");
  });

  it("checks anchor case and missing headings instead of only file existence", () => {
    const result = runDocsCheck({
      "README.md": "[大小写](guide.md#API) [失效](guide.md#missing)",
      "guide.md": "# API",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("guide.md#API -> Markdown 锚点不存在");
    expect(result.stderr).toContain("guide.md#missing -> Markdown 锚点不存在");
  });

  it("does not interpret fragments of non-Markdown assets as heading IDs", () => {
    const result = runDocsCheck({
      "README.md": "[文件](asset.svg#shape)",
      "asset.svg": "fixture",
    });
    expect(result.status).toBe(0);
  });
});
