import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runDocsCheck } from "./helpers/docs-check";

describe("documentation root boundaries", () => {
  it("checks headings through a Markdown alias whose real file has another suffix", () => {
    const result = runDocsCheck(
      { "README.md": "[别名](alias.md#missing)", "body.txt": "# 接口" },
      (root) => {
        symlinkSync("body.txt", join(root, "alias.md"));
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("alias.md#missing -> Markdown 锚点不存在");
  });
  it("accepts a valid anchor from the contained real file behind a Markdown alias", () => {
    const result = runDocsCheck(
      { "README.md": "[别名](alias.md#接口)", "body.txt": "# 接口" },
      (root) => {
        symlinkSync("body.txt", join(root, "alias.md"));
      },
    );
    expect(result.status).toBe(0);
  });
  it("does not apply Markdown fragment rules to a non-Markdown logical link", () => {
    const result = runDocsCheck(
      { "README.md": "[资源](alias.txt#resource-fragment)", "guide.md": "# 接口" },
      (root) => {
        symlinkSync("guide.md", join(root, "alias.txt"));
      },
    );
    expect(result.status).toBe(0);
  });
  it("uses the decoded case-insensitive logical suffix for encoded Markdown aliases", () => {
    const result = runDocsCheck(
      { "README.md": "[别名](%E5%88%AB%E5%90%8D.MD#missing)", "body.txt": "# 接口" },
      (root) => {
        symlinkSync("body.txt", join(root, "别名.MD"));
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Markdown 锚点不存在");
  });
  it("still rejects a non-Markdown alias that resolves outside the root", () => {
    const result = runDocsCheck(
      { "README.md": "[资源](alias.txt#fragment)" },
      (root) => {
        symlinkSync(process.execPath, join(root, "alias.txt"));
      },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("符号链接超出文档根目录");
  });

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
