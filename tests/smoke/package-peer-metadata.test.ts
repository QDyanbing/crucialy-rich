import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

describe("required runtime peer metadata", () => {
  it("accepts explicit optional false for required peers", () => {
    const source = packageManifest("react");
    source.peerDependenciesMeta = { react: { optional: false }, "react-dom": {} };
    expect(runPackageCheck("validateReactPeers", source).status).toBe(0);
  });
  it.each([
    null,
    [],
    { react: null },
    { react: [] },
    { react: { optional: "false" } },
    { other: { optional: true } },
    { react: { unknown: true } },
  ])("rejects malformed or unrelated peer metadata %j", (metadata) => {
    const source = packageManifest("react");
    source.peerDependenciesMeta = metadata;
    expect(runPackageCheck("validatePeerMetadata", source).status).toBe(1);
  });
  it.each(["react", "react-dom"])(
    "does not make the required %s runtime optional",
    (name) => {
      const source = packageManifest("react");
      source.peerDependenciesMeta = { [name]: { optional: true } };
      expect(runPackageCheck("validateReactPeers", source).status).toBe(1);
    },
  );
});
