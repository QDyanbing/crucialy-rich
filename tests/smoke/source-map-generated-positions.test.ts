import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";
import { mappedSourceFixture, sourceMapBundle } from "./helpers/source-maps";

describe("generated bundle coordinate bounds", () => {
  it.each([
    mappedSourceFixture([[], [], [], [[0, 0, 0, 0]]]),
    mappedSourceFixture([[[1000, 0, 0, 0]]]),
    mappedSourceFixture([[], [], [[1, 0, 0, 0]]]),
    mappedSourceFixture([[[1000], [1001, 0, 0, 0]]]),
  ])("rejects out-of-file mapped and unmapped generated positions %#", (map) => {
    expect(
      runPackageCheck("validatePackedSourceMap", sourceMapBundle, map).status,
    ).toBe(1);
  });
  it("counts generated Unicode columns in UTF-16 code units", () => {
    const bundle = '"😀";\n//# sourceMappingURL=index.js.map\n';
    expect(
      runPackageCheck(
        "validatePackedSourceMap",
        bundle,
        mappedSourceFixture([[[5, 0, 0, 0]]]),
      ).status,
    ).toBe(0);
    expect(
      runPackageCheck(
        "validatePackedSourceMap",
        bundle,
        mappedSourceFixture([[[6, 0, 0, 0]]]),
      ).status,
    ).toBe(1);
  });
  it.each(["\n", "\r\n", "\r", "\u2028", "\u2029"])(
    "shares compiler line boundary handling across bundle and trailer %j",
    (separator) => {
      const bundle = `export const a = 1;${separator}export const b = 2;${separator}//# sourceMappingURL=index.js.map${separator}`;
      const map = mappedSourceFixture([[], [[1, 0, 0, 0]]]);
      expect(runPackageCheck("validatePackedSourceMap", bundle, map).status).toBe(0);
    },
  );
});
