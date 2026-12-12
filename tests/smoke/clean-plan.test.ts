import { existsSync } from "node:fs";
import { join, isAbsolute } from "node:path";
import { describe, expect, it } from "vitest";
import { cleanTargets, createCleanFixture } from "./helpers/clean-fixture";

describe("fixed cleanup planning", () => {
  it("lists the complete allowlist without removing any output", () => {
    const fixture = createCleanFixture();
    try {
      const output = fixture.write("packages/core/dist/index.js");
      const result = fixture.plan();
      expect(result.status).toBe(0);
      const plan = JSON.parse(result.stdout);
      expect(plan.entries.map((entry: { path: string }) => entry.path)).toEqual(
        cleanTargets,
      );
      expect(
        plan.entries.every((entry: { absolutePath: string }) =>
          isAbsolute(entry.absolutePath),
        ),
      ).toBe(true);
      expect(
        plan.entries.find(
          (entry: { path: string }) => entry.path === "packages/core/dist",
        ).exists,
      ).toBe(true);
      expect(
        plan.entries.find((entry: { path: string }) => entry.path === "coverage")
          .exists,
      ).toBe(false);
      expect(existsSync(output)).toBe(true);
      expect(existsSync(join(fixture.root, "coverage"))).toBe(false);
    } finally {
      fixture.cleanup();
    }
  });
});
