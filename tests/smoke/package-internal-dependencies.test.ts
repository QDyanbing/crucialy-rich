import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

const core = "@crucialy-rich/core";

describe("React to Core runtime dependency", () => {
  it.each([undefined, "*", "^99.0.0", "^0.1.0", "workspace:*"])(
    "rejects a missing or rewritten source edge even if the archive agrees: %s",
    (range) => {
      const source = packageManifest("react");
      source.dependencies[core] = range;
      const result = runPackageCheck(
        "validatePackedDependencies",
        source,
        source,
        source.version,
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(`${core}@workspace:^`);
    },
  );

  it.each([undefined, "workspace:^", "*", "^0.1.0"])(
    "requires the actual Core version in the packed range: %s",
    (range) => {
      const source = packageManifest("react");
      const packed = structuredClone(source);
      packed.dependencies[core] = range;
      const result = runPackageCheck(
        "validatePackedDependencies",
        source,
        packed,
        "0.2.0",
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(`${core}@^0.2.0`);
    },
  );

  it("follows the next candidate without pinning this release", () => {
    const source = packageManifest("react");
    source.version = "0.2.0";
    const packed = structuredClone(source);
    packed.dependencies[core] = "^0.2.0";
    expect(
      runPackageCheck("validatePackedDependencies", source, packed, source.version)
        .status,
    ).toBe(0);
  });
});
