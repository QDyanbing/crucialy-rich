import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";

const bundle = "export const value = 1;\n//# sourceMappingURL=index.js.map\n";
const map = {
  version: 3,
  sources: ["../src/index.ts"],
  sourcesContent: ["export const value = 1;"],
  names: [],
  mappings: "AAAA",
};
describe("packed source map completeness", () => {
  it("accepts embedded sources without requiring unpublished source files", () => {
    expect(runPackageCheck("validatePackedSourceMap", bundle, map).status).toBe(0);
  });
  it.each([
    { version: 2 },
    { file: "wrong.js" },
    { sources: [] },
    { sourcesContent: [] },
    { sourcesContent: [null] },
    { mappings: "" },
  ])("rejects incomplete map %j", (patch) => {
    expect(
      runPackageCheck("validatePackedSourceMap", bundle, { ...map, ...patch }).status,
    ).toBe(1);
  });
  it("rejects an external or missing sourceMappingURL", () => {
    expect(
      runPackageCheck(
        "validatePackedSourceMap",
        "//# sourceMappingURL=https://example.invalid/a.map",
        map,
      ).status,
    ).toBe(1);
    expect(
      runPackageCheck("validatePackedSourceMap", "export const value = 1;", map).status,
    ).toBe(1);
  });
});
