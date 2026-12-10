import { describe, expect, it } from "vitest";
import { runDocsCheck } from "./helpers/docs-check";

describe("documentation URL handling", () => {
  it("normalizes URL boundary controls and tabs before external classification", () => {
    const result = runDocsCheck({
      "README.md":
        '<a href="  https://example.invalid/a  ">外部</a> <a href="&#1;mailto:a@example.invalid&#31;">邮件</a> <a href="ht&#9;tps://example.invalid/a">制表</a> <a href=" //localhost/a ">网络路径</a>',
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("0 个本地链接");
  });
  it("normalizes local and repository-root references without losing Unicode filename spaces", () => {
    const result = runDocsCheck({
      "docs/guide.md":
        '<a href=" /README.md#首页 ">根路径</a> <a href=" ../README.md#首页 ">相对</a>',
      "README.md":
        '# 首页\n\n<a href="\u00a0guide.md#标题">Unicode 空格</a> <a href="%20guide.md#标题">编码空格</a>',
      "\u00a0guide.md": "# 标题",
      " guide.md": "# 标题",
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("4 个本地链接");
  });
  it("still rejects a missing or escaping target after normalization", () => {
    const result = runDocsCheck({
      "README.md": '<a href=" missing.md ">失效</a> <a href=" ../outside.md ">越界</a>',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("目标不存在");
    expect(result.stderr).toContain("链接超出文档根目录");
  });

  it("decodes paths after separating fragments and query strings", () => {
    const result = runDocsCheck({
      "README.md":
        "[中文](%E6%8C%87%E5%8D%97.md) [空格](<with space.md>) [井号](asset%23name.png?raw=1) [?](?view=1)",
      "指南.md": "# 指南",
      "with space.md": "# Space",
      "asset#name.png": "fixture",
    });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("4 个本地链接");
  });

  it("resolves root-relative paths against the selected repository root", () => {
    const result = runDocsCheck({
      "docs/guide.md": "[首页](/README.md)",
      "README.md": "[指南](/docs/guide.md)",
    });
    expect(result.status).toBe(0);
  });

  it("does not request external, protocol-relative or non-file URI schemes", () => {
    const result = runDocsCheck({
      "README.md":
        "[远端](https://example.invalid/missing) [邮件](mailto:test@example.invalid) [协议相对](//example.invalid/x) [自定义](custom:target)",
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("0 个本地链接");
  });

  it.each(["bad%ZZ.md", "bad%E4.md", "#bad%ZZ", "#bad%E4", "bad%2Fname.md"])(
    "rejects malformed local URL %s without a stack trace",
    (href) => {
      const result = runDocsCheck({ "README.md": `[失效](${href})` });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("链接编码或 URL 非法");
      expect(result.stderr).not.toContain("at file:");
    },
  );
});
