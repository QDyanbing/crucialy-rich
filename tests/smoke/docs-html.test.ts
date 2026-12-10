import { describe, expect, it } from "vitest";
import { runDocsCheck } from "./helpers/docs-check";

describe("HTML in Markdown documentation", () => {
  it("preserves inline template context rather than checking its inert links", () => {
    const result = runDocsCheck({
      "README.md":
        '正文 <template><a href="missing.md">惰性</a><img src="missing.png"></template> 结束',
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("0 个本地链接");
  });
  it("still checks active links adjacent to inert template contents", () => {
    const result = runDocsCheck({
      "README.md":
        '正文 <template><a href="inert.md">惰性</a></template> <a href="active.md">活动</a>',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("active.md -> 目标不存在");
    expect(result.stderr).not.toContain("inert.md");
  });
  it("keeps Markdown references and entities correct when parsing the full document", () => {
    const result = runDocsCheck({
      "README.md":
        '[指南][guide]\n\n[guide]: guide.md#接口\n\n<a href="asset&amp;name.png">资源</a>',
      "guide.md": "# 接口",
      "asset&name.png": "fixture",
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("2 个本地链接");
  });

  it("supports explicit IDs and legacy named anchors with exact case", () => {
    const result = runDocsCheck({
      "README.md":
        '<div id="API">接口</div>\n\n<a name="legacy"></a>\n\n[接口](#API) [旧锚点](#legacy)',
    });
    expect(result.status).toBe(0);
  });

  it("checks HTML anchor hrefs and image srcs as local links", () => {
    const result = runDocsCheck({
      "README.md": '<a href="guide.md#接口">指南</a>\n\n<img src="image.png" alt="图">',
      "guide.md": "# 接口",
      "image.png": "fixture",
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("2 个本地链接");
  });

  it("reports broken HTML targets and explicit IDs", () => {
    const result = runDocsCheck({
      "README.md":
        '<a href="#api">失效</a>\n\n<img src="missing.png">\n\n<div id="API"></div>',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("#api -> Markdown 锚点不存在");
    expect(result.stderr).toContain("missing.png -> 目标不存在");
  });

  it("does not treat code fences, comments or script strings as real HTML links", () => {
    const result = runDocsCheck({
      "README.md":
        '```html\n<a href="missing.md" id="fake"></a>\n```\n\n<!-- <a href="missing.md"> -->\n\n<script>const x = \'<img src="missing.png">\';</script>',
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("0 个本地链接");
  });

  it("does not count IDs in fenced examples or inert template contents", () => {
    const result = runDocsCheck({
      "README.md":
        '```html\n<div id="fake"></div>\n```\n\n<template><div id="inert"></div></template>\n\n[a](#fake) [b](#inert)',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("#fake -> Markdown 锚点不存在");
    expect(result.stderr).toContain("#inert -> Markdown 锚点不存在");
  });
});
