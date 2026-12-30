import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";
import { sourceMapBundle, sourceMapFixture } from "./helpers/source-maps";

describe("compiler source map trailer", () => {
  it.each([
    sourceMapBundle,
    sourceMapBundle.trimEnd(),
    sourceMapBundle.replaceAll("\n", "\r\n"),
  ])(
    "accepts the standalone local trailer with supported line endings %#",
    (bundle) => {
      expect(
        runPackageCheck("validatePackedSourceMap", bundle, sourceMapFixture()).status,
      ).toBe(0);
    },
  );
  it.each([
    "export const value = 1;//# sourceMappingURL=index.js.map\n",
    "prefix//# sourceMappingURL=index.js.map",
    sourceMapBundle.replace("index.js.map", "https://example.invalid/index.js.map"),
    sourceMapBundle.replace("index.js.map", "index.js.map?query"),
    sourceMapBundle + "export const after = 2;",
  ])("rejects inline, redirected or non-final compiler references %#", (bundle) => {
    expect(
      runPackageCheck("validatePackedSourceMap", bundle, sourceMapFixture()).status,
    ).toBe(1);
  });
});
