import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runDocsCheck } from "./helpers/docs-check";

describe("documentation root boundaries", () => {
  it.each(["../outside.md", "%2e%2e/outside.md", "../../outside.md"])(
    "rejects links escaping the root: %s",
    (href) => {
      const result = runDocsCheck({ "README.md": `[越界](${href})` });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("链接超出文档根目录");
    },
  );

  it("rejects outward file symlinks even when the target exists", () => {
    const result = runDocsCheck({ "README.md": "[外部](outside.md)" }, (root) => {
      symlinkSync(process.execPath, join(root, "outside.md"));
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("符号链接超出文档根目录");
  });

  it("rejects outward directory symlinks", () => {
    const result = runDocsCheck({ "README.md": "[外部](outside)" }, (root) => {
      symlinkSync("..", join(root, "outside"), "dir");
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("符号链接超出文档根目录");
  });

  it("accepts in-root symlink targets without recursively scanning symlink directories", () => {
    const result = runDocsCheck(
      {
        "README.md": "[别名](alias.md) [目录](loop)",
        "guide.md": "# 指南",
      },
      (root) => {
        symlinkSync("guide.md", join(root, "alias.md"));
        symlinkSync(".", join(root, "loop"), "dir");
      },
    );
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("2 个 Markdown 文件");
  });

  it("reports dangling links without following them during document discovery", () => {
    const result = runDocsCheck({ "README.md": "[损坏](alias.md)" }, (root) => {
      symlinkSync("missing.md", join(root, "alias.md"));
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("目标不存在");
  });
});
