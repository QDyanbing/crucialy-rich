import { readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cleanTargets, createCleanFixture } from "./helpers/clean-fixture";

describe("cleanup preview", () => {
  it("lists every generated directory without deleting or changing its contents", () => {
    const fixture = createCleanFixture();
    try {
      for (const path of cleanTargets) fixture.write(`${path}/output.txt`, path);
      const result = fixture.run(["--dry-run"]);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("预览完成，未删除任何文件");
      for (const path of cleanTargets) {
        expect(result.stdout).toContain(`将清理：${path}`);
        expect(readFileSync(join(fixture.root, path, "output.txt"), "utf8")).toBe(path);
      }
    } finally {
      fixture.cleanup();
    }
  });

  it("lists missing paths without creating them", () => {
    const fixture = createCleanFixture();
    try {
      const result = fixture.run(["--dry-run"]);
      expect(result.status).toBe(0);
      for (const path of cleanTargets)
        expect(result.stdout).toContain(`不存在：${path}`);
    } finally {
      fixture.cleanup();
    }
  });

  it("does not treat an unsafe preview as a successful plan", () => {
    const fixture = createCleanFixture();
    const outside = createCleanFixture();
    try {
      symlinkSync(outside.root, join(fixture.root, "apps"), "dir");
      const result = fixture.run(["--dry-run"]);
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain("父路径是符号链接");
      expect(result.stdout).not.toContain("预览完成");
    } finally {
      fixture.cleanup();
      outside.cleanup();
    }
  });
});
