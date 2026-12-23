import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

describe("public React peer ranges", () => {
  it("reads both ranges from the actual package declaration", () => {
    const source = packageManifest("react");
    const result = runPackageCheck("validateReactPeers", source);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual(source.peerDependencies);
  });
  it.each([undefined, "", " ", "latest", "workspace:^", "file:../react", 18])(
    "rejects an unusable React peer range %j",
    (range) => {
      const source = packageManifest("react");
      source.peerDependencies.react = range;
      expect(runPackageCheck("validateReactPeers", source).status).toBe(1);
    },
  );
  it("rejects a missing React DOM peer or a different supported range", () => {
    const source = packageManifest("react");
    delete source.peerDependencies["react-dom"];
    expect(runPackageCheck("validateReactPeers", source).status).toBe(1);
    source.peerDependencies["react-dom"] = ">=19 <20";
    expect(runPackageCheck("validateReactPeers", source).status).toBe(1);
  });
  it("accepts whitespace differences normalized by semver", () => {
    const source = packageManifest("react");
    source.peerDependencies["react-dom"] = ">=18   <20";
    expect(runPackageCheck("validateReactPeers", source).status).toBe(0);
  });
});
