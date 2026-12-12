import { mkdirSync, readFileSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCleanFixture } from "./helpers/clean-fixture";

describe("cleanup ancestor boundaries", () => {
  it.each([
    ["apps", "demo/dist"],
    ["apps/demo", "dist"],
    ["packages", "core/dist"],
    ["packages/core", "dist"],
    ["packages/react", "dist"],
  ])("rejects the linked ancestor %s before removing any outputs", (parent, output) => {
    const fixture = createCleanFixture();
    const outside = createCleanFixture();
    try {
      const sentinel = outside.write(`${output}/sentinel.txt`, "outside");
      const coverage = fixture.write("coverage/sentinel.txt", "inside");
      const link = join(fixture.root, parent);
      mkdirSync(dirname(link), { recursive: true });
      symlinkSync(outside.root, link, "dir");
      const result = fixture.run();
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain("父路径是符号链接");
      expect(readFileSync(sentinel, "utf8")).toBe("outside");
      expect(readFileSync(coverage, "utf8")).toBe("inside");
    } finally {
      fixture.cleanup();
      outside.cleanup();
    }
  });

  it("also rejects an ancestor alias that points inside the workspace", () => {
    const fixture = createCleanFixture();
    try {
      const sentinel = fixture.write("real-core/dist/sentinel.txt");
      mkdirSync(join(fixture.root, "packages"));
      symlinkSync(
        join(fixture.root, "real-core"),
        join(fixture.root, "packages/core"),
        "dir",
      );
      expect(fixture.run().status).not.toBe(0);
      expect(readFileSync(sentinel, "utf8")).toBe("keep");
    } finally {
      fixture.cleanup();
    }
  });
});
