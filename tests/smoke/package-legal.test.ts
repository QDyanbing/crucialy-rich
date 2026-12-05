import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";

const license = readFileSync(new URL("../../LICENSE", import.meta.url), "utf8");
const readme = "# @crucialy-rich/core\n\n中文包说明。\n";
describe("packed legal and usage files", () => {
  it("preserves complete MIT text and Chinese README bytes", () => {
    expect(
      runPackageCheck(
        "validatePackedLegalFiles",
        { LICENSE: license, "README.md": readme },
        license,
        readme,
      ).status,
    ).toBe(0);
  });
  it.each([
    { LICENSE: "MIT" },
    { "README.md": "# Wrong" },
    { LICENSE: "" },
    { "README.md": undefined },
  ])("rejects incomplete packed files %j", (patch) => {
    expect(
      runPackageCheck(
        "validatePackedLegalFiles",
        { LICENSE: license, "README.md": readme, ...patch },
        license,
        readme,
      ).status,
    ).toBe(1);
  });
});
