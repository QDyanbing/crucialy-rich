import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cleanTargets, createCleanFixture } from "./helpers/clean-fixture";

describe("generated output cleanup contract", () => {
  it("removes exactly the known outputs while retaining sources, Git and dependencies", () => {
    const fixture = createCleanFixture();
    try {
      for (const path of cleanTargets) fixture.write(`${path}/nested/output.txt`);
      const preserved = [
        "packages/core/src/index.ts",
        "apps/demo/src/index.tsx",
        "docs/guide.md",
        ".git/config",
        "node_modules/example/index.js",
        "other/dist/file.txt",
      ];
      for (const path of preserved) fixture.write(path);
      expect(fixture.run().status).toBe(0);
      for (const path of cleanTargets)
        expect(existsSync(join(fixture.root, path))).toBe(false);
      for (const path of preserved)
        expect(readFileSync(join(fixture.root, path), "utf8")).toBe("keep");
    } finally {
      fixture.cleanup();
    }
  });

  it("anchors cleanup to the script location rather than the current directory", () => {
    const fixture = createCleanFixture();
    try {
      fixture.write("packages/core/dist/index.js");
      const unrelated = fixture.write("nested/dist/index.js");
      expect(fixture.run([], join(fixture.root, "nested")).status).toBe(0);
      expect(existsSync(join(fixture.root, "packages/core/dist"))).toBe(false);
      expect(readFileSync(unrelated, "utf8")).toBe("keep");
    } finally {
      fixture.cleanup();
    }
  });

  it("is idempotent when every generated directory is already absent", () => {
    const fixture = createCleanFixture();
    try {
      expect(fixture.run().status).toBe(0);
      expect(fixture.run().status).toBe(0);
    } finally {
      fixture.cleanup();
    }
  });
});
