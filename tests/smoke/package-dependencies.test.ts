import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

describe("packed dependency conversion", () => {
  it("preserves core external dependency pins", () => {
    const source = packageManifest();
    expect(
      runPackageCheck("validatePackedDependencies", source, source, source.version)
        .status,
    ).toBe(0);
  });
  it("requires workspace core to become the matching compatible range", () => {
    const source = packageManifest("react");
    const packed = structuredClone(source);
    packed.dependencies["@crucialy-rich/core"] = `^${packageManifest().version}`;
    expect(
      runPackageCheck(
        "validatePackedDependencies",
        source,
        packed,
        packageManifest().version,
      ).status,
    ).toBe(0);
    packed.dependencies["@crucialy-rich/core"] = "^0.0.0";
    expect(
      runPackageCheck(
        "validatePackedDependencies",
        source,
        packed,
        packageManifest().version,
      ).status,
    ).toBe(1);
  });
  it.each([
    "workspace:^",
    "file:../core",
    "link:../core",
    "portal:../core",
    "../core",
    "/tmp/core",
  ])("rejects unpublished dependency %s", (version) => {
    const source = packageManifest("react");
    const packed = structuredClone(source);
    packed.dependencies["@crucialy-rich/core"] = version;
    expect(
      runPackageCheck(
        "validatePackedDependencies",
        source,
        packed,
        packageManifest().version,
      ).status,
    ).toBe(1);
  });
  it("does not silently move React peers into bundled runtime dependencies", () => {
    const source = packageManifest("react");
    const packed = structuredClone(source);
    packed.dependencies["@crucialy-rich/core"] = `^${packageManifest().version}`;
    packed.dependencies.react = "18.3.1";
    expect(
      runPackageCheck(
        "validatePackedDependencies",
        source,
        packed,
        packageManifest().version,
      ).status,
    ).toBe(1);
  });
});
