import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";
import { sourceMapBundle, sourceMapFixture } from "./helpers/source-maps";

describe("compiler canonical VLQ mappings", () => {
  it.each(["AAAA", "AAAAA", "A,CAAA"])(
    "accepts valid mapped, named and mixed segments %s",
    (mappings) => {
      expect(
        runPackageCheck(
          "validatePackedSourceMap",
          sourceMapBundle,
          sourceMapFixture({ mappings }),
        ).status,
      ).toBe(0);
    },
  );
  it.each([
    "!!!!",
    "AA$A",
    "AAAA\n",
    "g",
    "AA",
    "AAAAAA",
    "AAAA,",
    "AAAA,,CAAA",
    "gA",
    "CAAA,DAAA",
    "DAAA",
  ])("rejects malformed or noncanonical compiler mappings %s", (mappings) => {
    expect(
      runPackageCheck(
        "validatePackedSourceMap",
        sourceMapBundle,
        sourceMapFixture({ mappings }),
      ).status,
    ).toBe(1);
  });
});
