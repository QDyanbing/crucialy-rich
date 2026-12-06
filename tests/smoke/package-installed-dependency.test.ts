import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";

const request = { name: "react", owner: "@crucialy-rich/react", range: ">=18 <20" };
describe("installed consumer dependency versions", () => {
  it.each(["18.3.1", "19.0.0"])(
    "accepts a stable version in the declared range: %s",
    (version) => {
      expect(
        runPackageCheck("validateInstalledDependency", request, {
          name: "react",
          version,
        }).status,
      ).toBe(0);
    },
  );
  it.each(["17.0.2", "20.0.0", "19.0.0-rc.1", "invalid"])(
    "rejects unsupported version %s",
    (version) => {
      expect(
        runPackageCheck("validateInstalledDependency", request, {
          name: "react",
          version,
        }).status,
      ).toBe(1);
    },
  );
  it("requires an exact runtime dependency pin when declared", () => {
    const pinned = { ...request, range: "18.3.1" };
    expect(
      runPackageCheck("validateInstalledDependency", pinned, {
        name: "react",
        version: "18.3.1",
      }).status,
    ).toBe(0);
    expect(
      runPackageCheck("validateInstalledDependency", pinned, {
        name: "react",
        version: "18.3.2",
      }).status,
    ).toBe(1);
  });
  it.each([
    "workspace:^",
    "file:../react",
    "link:../react",
    "git+https://example.invalid/react",
    "not a range",
  ])("rejects unsupported dependency spec %s", (range) => {
    const result = runPackageCheck(
      "validateInstalledDependency",
      { ...request, range },
      { name: "react", version: "18.3.1" },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("仅支持 registry semver 范围");
  });
  it("does not accept an installed alias under the wrong package name", () => {
    expect(
      runPackageCheck("validateInstalledDependency", request, {
        name: "not-react",
        version: "18.3.1",
      }).status,
    ).toBe(1);
  });
});
