import { lstatSync, mkdirSync, readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCleanFixture } from "./helpers/clean-fixture";

describe("cleanup target kinds", () => {
  it.each(["directory", "file", "dangling"])(
    "preserves a %s symlink target and refuses the whole plan",
    (kind) => {
      const fixture = createCleanFixture();
      const outside = createCleanFixture();
      try {
        const sentinel = outside.write("sentinel.txt", "outside");
        const target =
          kind === "directory"
            ? outside.root
            : kind === "file"
              ? sentinel
              : join(outside.root, "missing");
        const coverage = fixture.write("coverage/sentinel.txt");
        mkdirSync(join(fixture.root, "packages/core"), { recursive: true });
        const link = join(fixture.root, "packages/core/dist");
        symlinkSync(target, link);
        const result = fixture.run();
        expect(result.status).not.toBe(0);
        expect(result.stderr).toContain("目标是符号链接");
        expect(lstatSync(link).isSymbolicLink()).toBe(true);
        expect(readFileSync(sentinel, "utf8")).toBe("outside");
        expect(readFileSync(coverage, "utf8")).toBe("keep");
      } finally {
        fixture.cleanup();
        outside.cleanup();
      }
    },
  );

  it.each([
    ["packages/core/dist", "目标不是目录"],
    ["packages/core", "父路径不是目录"],
  ])("does not remove an unexpected file at %s", (path, message) => {
    const fixture = createCleanFixture();
    try {
      const sentinel = fixture.write(path);
      const coverage = fixture.write("coverage/sentinel.txt");
      const result = fixture.run();
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain(message);
      expect(readFileSync(sentinel, "utf8")).toBe("keep");
      expect(readFileSync(coverage, "utf8")).toBe("keep");
    } finally {
      fixture.cleanup();
    }
  });
});
