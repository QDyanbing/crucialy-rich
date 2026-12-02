import { describe, expect, it } from "vitest";
import { runDocsCheck } from "./helpers/docs-check";

describe("documentation file links", () => {
  it("resolves nested relative links, reference links and image assets", () => {
    const result = runDocsCheck({
      "README.md": "[指南](docs/guide.md)\n\n[指南][guide]\n\n[guide]: docs/guide.md",
      "docs/guide.md": "[返回](../README.md) ![图片](../asset.png)",
      "asset.png": "fixture",
    });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("2 个 Markdown 文件，4 个本地链接");
  });

  it("reports every broken link with its source and target", () => {
    const result = runDocsCheck({
      "README.md": "[缺失](missing.md) ![图片](missing.png)",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("README.md: missing.md -> 目标不存在");
    expect(result.stderr).toContain("README.md: missing.png -> 目标不存在");
  });

  it("does not interpret fenced or inline code as links", () => {
    const result = runDocsCheck({
      "README.md": "`[示例](missing.md)`\n\n```md\n[示例](missing.md)\n```",
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("0 个本地链接");
  });

  it("skips generated files and dependencies, but scans hidden template directories", () => {
    const result = runDocsCheck({
      "README.md": "# 文档",
      "node_modules/example/README.md": "[跳过](missing.md)",
      "apps/demo/dist/README.md": "[跳过](missing.md)",
      "playwright-report/README.md": "[跳过](missing.md)",
      ".github/PULL_REQUEST_TEMPLATE.md": "[检查](missing.md)",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(".github/PULL_REQUEST_TEMPLATE.md");
    expect(result.stderr).not.toContain("node_modules");
    expect(result.stderr).not.toContain("dist/README");
    expect(result.stderr).not.toContain("playwright-report");
  });
});
