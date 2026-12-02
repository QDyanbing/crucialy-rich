import { describe, expect, it } from "vitest";
import { runDocsCheck } from "./helpers/docs-check";

describe("documentation URL handling", () => {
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
