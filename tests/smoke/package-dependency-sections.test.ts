import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

const invalid = ["dependencies", "optionalDependencies", "peerDependencies"].flatMap(
  (section) => [null, ["18.3.1"], "18.3.1"].map((value) => ({ section, value })),
);
describe("dependency section object contracts", () => {
  it.each(invalid)("rejects malformed $section: $value", ({ section, value }) => {
    const source = packageManifest();
    source[section] = value;
    const result = runPackageCheck("createConsumerDependencies", [source]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`${section} 必须是对象`);
  });
  it.each([null, [], "manifest"])("rejects non-object manifests %j", (manifest) => {
    expect(runPackageCheck("createConsumerDependencies", [manifest]).status).toBe(1);
  });
  it("keeps omitted sections and explicit empty objects valid", () => {
    const source = { name: "fixture" };
    expect(runPackageCheck("createConsumerDependencies", [source]).status).toBe(0);
    expect(
      runPackageCheck("createConsumerDependencies", [
        { ...source, dependencies: {}, optionalDependencies: {}, peerDependencies: {} },
      ]).status,
    ).toBe(0);
  });
  it("does not hide malformed peer sections behind absent metadata", () => {
    const source = { ...packageManifest(), peerDependencies: null };
    expect(runPackageCheck("validatePeerMetadata", source).status).toBe(1);
  });
});
