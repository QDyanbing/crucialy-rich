import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";
import { sourceMapBundle, sourceMapFixture } from "./helpers/source-maps";

describe("actual source map references", () => {
  it.each(["A", ";", "A;A"])(
    "rejects non-empty mappings without any original position %s",
    (mappings) => {
      const result = runPackageCheck(
        "validatePackedSourceMap",
        sourceMapBundle,
        sourceMapFixture({ mappings }),
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("至少包含一个原始映射");
    },
  );
  it("reports mapped and unmapped segment counts without requiring every segment to be mapped", () => {
    const result = runPackageCheck(
      "validatePackedSourceMap",
      sourceMapBundle,
      sourceMapFixture({ mappings: "A,CAAA,CAAAA" }),
    );
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      sources: 1,
      names: 1,
      mappedSegments: 2,
      unmappedSegments: 1,
    });
  });
});
