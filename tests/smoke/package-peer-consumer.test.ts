import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";

const ranges = { react: ">=18 <20", "react-dom": ">=18 <20" };
const react = { name: "react", version: "18.3.1" };
const dom = {
  name: "react-dom",
  version: "18.3.1",
  peerDependencies: { react: "^18.3.1" },
};
describe("consumer React pair compatibility", () => {
  it.each(["18.3.1", "19.0.0"])(
    "accepts compatible metadata for %s without claiming a runtime matrix",
    (version) => {
      expect(
        runPackageCheck(
          "validateReactPeerInstallation",
          { ...react, version },
          { ...dom, version, peerDependencies: { react: `^${version}` } },
          ranges,
        ).status,
      ).toBe(0);
    },
  );
  it("rejects a pair that satisfies our ranges but violates React DOM's own peer", () => {
    const result = runPackageCheck(
      "validateReactPeerInstallation",
      react,
      { ...dom, version: "19.0.0", peerDependencies: { react: "^19.0.0" } },
      ranges,
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("react-dom 的 react@18.3.1 不满足 ^19.0.0");
  });
  it.each([undefined, "", "latest", "file:../react"])(
    "rejects missing or invalid React DOM peer constraints %j",
    (range) => {
      expect(
        runPackageCheck(
          "validateReactPeerInstallation",
          react,
          { ...dom, peerDependencies: { react: range } },
          ranges,
        ).status,
      ).toBe(1);
    },
  );
  it.each([
    [null, dom],
    [react, null],
    [{ ...react, version: "20.0.0" }, dom],
    [react, { ...dom, name: "other" }],
  ])(
    "rejects missing, out-of-range or incorrectly identified peers %#",
    (left, right) => {
      expect(
        runPackageCheck("validateReactPeerInstallation", left, right, ranges).status,
      ).toBe(1);
    },
  );
});
