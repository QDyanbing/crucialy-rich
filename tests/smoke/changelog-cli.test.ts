import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { invokeChangelogCheck, validChangelog } from "./helpers/changelog-checks";

describe("changelog CLI", () => {
  it("reads paths with spaces without rewriting valid or invalid input", () => {
    const root = mkdtempSync(join(tmpdir(), "rich changelog fixture-"));
    try {
      const file = join(root, "change log.md");
      for (const [source, status] of [
        [validChangelog, 0],
        ["# invalid\n", 1],
      ] as const) {
        writeFileSync(file, source);
        const result = invokeChangelogCheck(["--file", file]);
        expect(result.status).toBe(status);
        expect(readFileSync(file, "utf8")).toBe(source);
        expect(result.stderr).not.toContain("at file:");
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  it("anchors the default file to the repository rather than the caller cwd", () => {
    const root = mkdtempSync(join(tmpdir(), "rich changelog cwd-"));
    try {
      writeFileSync(join(root, "CHANGELOG.md"), "invalid");
      const result = invokeChangelogCheck([], root);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("变更记录检查通过");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  it.each([
    ["--unknown"],
    ["--file"],
    ["--file", "--help"],
    ["--help", "--file", "x"],
    ["--file", "x", "--file", "y"],
  ])("rejects malformed options %j", (...args) => {
    const result = invokeChangelogCheck(args);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("用法：");
  });
  it("distinguishes an unreadable path from invalid content", () => {
    const root = mkdtempSync(join(tmpdir(), "rich changelog missing-"));
    try {
      expect(invokeChangelogCheck(["--file", join(root, "missing.md")]).status).toBe(2);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  it("prints help without inspecting a changelog", () => {
    const result = invokeChangelogCheck(["--help"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("用法：");
  });
});
