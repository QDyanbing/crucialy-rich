import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

function pair() {
  const source = packageManifest("react");
  source.peerDependenciesMeta = { react: { optional: false } };
  const packed = structuredClone(source);
  packed.dependencies["@crucialy-rich/core"] = `^${source.version}`;
  return { source, packed };
}
describe("packed peer metadata preservation", () => {
  it("preserves explicit required-peer metadata", () => {
    const { source, packed } = pair();
    expect(
      runPackageCheck("validatePackedDependencies", source, packed, source.version)
        .status,
    ).toBe(0);
  });
  it.each(["drop", "change", "add"])("rejects metadata drift (%s)", (kind) => {
    const { source, packed } = pair();
    if (kind === "drop") delete packed.peerDependenciesMeta;
    if (kind === "change") packed.peerDependenciesMeta.react.optional = true;
    if (kind === "add") delete source.peerDependenciesMeta;
    expect(
      runPackageCheck("validatePackedDependencies", source, packed, source.version)
        .status,
    ).toBe(1);
  });
  it("rejects matching but malformed metadata instead of trusting equality", () => {
    const { source, packed } = pair();
    source.peerDependenciesMeta = packed.peerDependenciesMeta = [];
    expect(
      runPackageCheck("validatePackedDependencies", source, packed, source.version)
        .status,
    ).toBe(1);
  });
  it("does not accept both source and packed React peers becoming optional", () => {
    const { source, packed } = pair();
    source.peerDependenciesMeta.react.optional =
      packed.peerDependenciesMeta.react.optional = true;
    expect(
      runPackageCheck("validatePackedDependencies", source, packed, source.version)
        .status,
    ).toBe(1);
  });
});
