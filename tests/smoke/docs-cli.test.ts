import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { invokeDocsCheck } from "./helpers/docs-check";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "rich-docs-cli-"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("documentation CLI diagnostics", () => {
  it("prints help without requiring any documentation", () => {
    const result = invokeDocsCheck(["--help"], root);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("[--root <目录>]");
    expect(result.stderr).toBe("");
  });

  it.each([["--unknown"], ["--root"], ["--root", "--help"], ["--help", "extra"]])(
    "rejects invalid arguments %j",
    (...args) => {
      const result = invokeDocsCheck(args, root);
      expect(result.status).toBe(2);
      expect(result.stderr).toContain("用法：");
      expect(result.stderr).not.toContain("at file:");
    },
  );

  it("rejects a missing root without an unhandled stack", () => {
    const result = invokeDocsCheck(["--root", join(root, "missing")]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("文档检查失败：");
    expect(result.stderr).not.toContain("at file:");
  });

  it("rejects a file as the scan root", () => {
    writeFileSync(join(root, "README.md"), "# 文档");
    const result = invokeDocsCheck(["--root", join(root, "README.md")]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("文档根目录必须是目录");
  });

  it("does not silently pass an empty scan", () => {
    const result = invokeDocsCheck(["--root", root]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("拒绝空检查");
  });

  it("uses the script repository rather than the caller working directory by default", () => {
    writeFileSync(join(root, "README.md"), "[无关](missing.md)");
    const result = invokeDocsCheck([], root);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("文档检查通过");
  });

  it("does not rewrite or generate files while checking", () => {
    const source = "# 中文 标题\n\n[有效](#中文-标题)";
    writeFileSync(join(root, "README.md"), source);
    const result = invokeDocsCheck(["--root", root]);
    expect(result.status).toBe(0);
    expect(readdirSync(root)).toEqual(["README.md"]);
    expect(readFileSync(join(root, "README.md"), "utf8")).toBe(source);
  });
});
