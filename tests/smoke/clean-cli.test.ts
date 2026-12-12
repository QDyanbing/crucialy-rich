import { readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCleanFixture } from "./helpers/clean-fixture";

describe("cleanup CLI diagnostics", () => {
  it.each([
    ["--unknown"],
    ["--force"],
    ["--dryrun"],
    ["packages/core/dist"],
    ["--dry-run", "--dry-run"],
    ["--help", "--dry-run"],
  ])(
    "refuses unsupported or ambiguous arguments %j without deleting outputs",
    (...args) => {
      const fixture = createCleanFixture();
      try {
        const output = fixture.write("coverage/output.txt");
        const result = fixture.run(args);
        expect(result.status).toBe(1);
        expect(result.stderr).toContain("清理失败：用法：");
        expect(result.stderr).not.toContain("at file:");
        expect(readFileSync(output, "utf8")).toBe("keep");
      } finally {
        fixture.cleanup();
      }
    },
  );

  it("prints help before inspecting an unsafe workspace", () => {
    const fixture = createCleanFixture();
    const outside = createCleanFixture();
    try {
      const output = fixture.write("coverage/output.txt");
      symlinkSync(outside.root, join(fixture.root, "apps"), "dir");
      const result = fixture.run(["--help"]);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("用法：pnpm clean");
      expect(result.stderr).toBe("");
      expect(readFileSync(output, "utf8")).toBe("keep");
    } finally {
      fixture.cleanup();
      outside.cleanup();
    }
  });

  it("reports path validation failures without an unhandled stack", () => {
    const fixture = createCleanFixture();
    try {
      fixture.write("packages/core/dist");
      const result = fixture.run();
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("清理失败：拒绝清理 packages/core/dist");
      expect(result.stderr).not.toContain("at file:");
    } finally {
      fixture.cleanup();
    }
  });
});
