import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";
import { sourceMapBundle, sourceMapFixture } from "./helpers/source-maps";

describe("flat archive source map schema", () => {
  it.each([null, [], "map", 3])("rejects non-object maps %j", (map) => {
    expect(
      runPackageCheck("validatePackedSourceMap", sourceMapBundle, map).status,
    ).toBe(1);
  });
  it.each([
    { sections: [] },
    { sourceRoot: "https://example.invalid/" },
    { sourceRoot: null },
    { names: undefined },
    { names: "value" },
    { names: [null] },
    { sources: [1] },
    { version: "3" },
  ])("rejects unsupported or malformed metadata %j", (patch) => {
    expect(
      runPackageCheck(
        "validatePackedSourceMap",
        sourceMapBundle,
        sourceMapFixture(patch),
      ).status,
    ).toBe(1);
  });
  it.each(["", " ", null, 42])("rejects an empty or non-string bundle %j", (bundle) => {
    expect(
      runPackageCheck("validatePackedSourceMap", bundle, sourceMapFixture()).status,
    ).toBe(1);
  });
  it("permits empty embedded files, an absent file field and an empty sourceRoot", () => {
    expect(
      runPackageCheck(
        "validatePackedSourceMap",
        sourceMapBundle,
        sourceMapFixture({ sourcesContent: [""], sourceRoot: "" }),
      ).status,
    ).toBe(0);
  });
});
