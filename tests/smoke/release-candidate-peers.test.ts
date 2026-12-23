import { describe, expect, it } from "vitest";
import {
  publicManifests,
  rootManifest,
  runCandidateCheck,
} from "./helpers/release-candidate";

describe("release candidate peer metadata", () => {
  it("derives changed ranges from the source instead of a hardcoded default", () => {
    const packages = structuredClone(publicManifests);
    const peers = { react: ">=19 <20", "react-dom": ">=19 <20" };
    packages[1].peerDependencies = peers;
    const result = runCandidateCheck("createReleaseCandidate", rootManifest, packages);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).peers).toEqual(peers);
  });
  it.each(["missing", "optional", "mismatch", "tag"])(
    "rejects an invalid declared peer contract (%s)",
    (kind) => {
      const packages = structuredClone(publicManifests);
      const react = packages.find(
        (manifest) => manifest.name === "@crucialy-rich/react",
      );
      if (kind === "missing") delete react.peerDependencies["react-dom"];
      if (kind === "optional")
        react.peerDependenciesMeta = { react: { optional: true } };
      if (kind === "mismatch") react.peerDependencies["react-dom"] = ">=19 <20";
      if (kind === "tag") react.peerDependencies.react = "latest";
      expect(
        runCandidateCheck("createReleaseCandidate", rootManifest, packages).status,
      ).toBe(1);
    },
  );
});
