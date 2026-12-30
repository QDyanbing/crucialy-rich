import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";
import { mappedSourceFixture, sourceMapBundle } from "./helpers/source-maps";

describe("embedded source coordinate bounds", () => {
  it.each([
    mappedSourceFixture([[[0, 0, 1, 0]]]),
    mappedSourceFixture([[[0, 0, 0, 1000]]]),
    mappedSourceFixture([[[0, 0, -1, 0]]]),
    mappedSourceFixture([[[0, 0, 0, -1]]]),
  ])("rejects negative or nonexistent original coordinates %#", (map) => {
    expect(
      runPackageCheck("validatePackedSourceMap", sourceMapBundle, map).status,
    ).toBe(1);
  });
  it("counts columns in UTF-16 units and permits the end-of-line position", () => {
    const valid = mappedSourceFixture([[[0, 0, 0, 4]]], { sourcesContent: ["甲😀乙"] });
    expect(
      runPackageCheck("validatePackedSourceMap", sourceMapBundle, valid).status,
    ).toBe(0);
    const invalid = mappedSourceFixture([[[0, 0, 0, 5]]], {
      sourcesContent: ["甲😀乙"],
    });
    expect(
      runPackageCheck("validatePackedSourceMap", sourceMapBundle, invalid).status,
    ).toBe(1);
  });
  it.each(["\n", "\r\n", "\r", "\u2028", "\u2029"])(
    "counts compiler-supported line breaks and the trailing empty line %j",
    (separator) => {
      const map = mappedSourceFixture([[[0, 0, 2, 0]]], {
        sourcesContent: [`one${separator}two${separator}`],
      });
      expect(
        runPackageCheck("validatePackedSourceMap", sourceMapBundle, map).status,
      ).toBe(0);
    },
  );
  it("bounds a column against its own line, not the whole source", () => {
    const map = mappedSourceFixture([[[0, 0, 1, 4]]], {
      sourcesContent: ["long first line\ntwo"],
    });
    expect(
      runPackageCheck("validatePackedSourceMap", sourceMapBundle, map).status,
    ).toBe(1);
  });
});
