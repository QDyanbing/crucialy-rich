import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";
import { mappedSourceFixture, sourceMapBundle } from "./helpers/source-maps";

describe("source map source and name indices", () => {
  it.each([
    mappedSourceFixture([[[0, 1, 0, 0]]]),
    mappedSourceFixture([[[0, -1, 0, 0]]]),
    mappedSourceFixture([[[0, 0, 0, 0, 1]]]),
    mappedSourceFixture([[[0, 0, 0, 0, -1]]]),
    mappedSourceFixture([[[0, 0, 0, 0, 0]]], { names: [] }),
  ])("rejects missing or negative references %#", (map) => {
    expect(
      runPackageCheck("validatePackedSourceMap", sourceMapBundle, map).status,
    ).toBe(1);
  });
  it("accepts a reference to the second embedded source", () => {
    const map = mappedSourceFixture([[[0, 1, 0, 0]]], {
      sources: ["../src/a.ts", "../src/b.ts"],
      sourcesContent: ["first", "second"],
    });
    expect(
      runPackageCheck("validatePackedSourceMap", sourceMapBundle, map).status,
    ).toBe(0);
  });
  it("does not require names for a four-field segment", () => {
    expect(
      runPackageCheck(
        "validatePackedSourceMap",
        sourceMapBundle,
        mappedSourceFixture([[[0, 0, 0, 0]]], { names: [] }),
      ).status,
    ).toBe(0);
  });
  it("accepts a valid named mapping", () => {
    expect(
      runPackageCheck(
        "validatePackedSourceMap",
        sourceMapBundle,
        mappedSourceFixture([[[0, 0, 0, 0, 0]]]),
      ).status,
    ).toBe(0);
  });
});
