import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

describe("packed package identity", () => {
  it.each(["core", "react"])("accepts preserved %s identity", (name) => {
    const source = packageManifest(name);
    const result = runPackageCheck("validatePackageIdentity", source, source);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
  });

  it.each([
    ["name", "wrong-package"],
    ["version", "0.0.0"],
    ["license", "UNLICENSED"],
    ["type", "commonjs"],
    ["private", true],
    ["sideEffects", true],
    ["publishConfig", { access: "restricted" }],
  ])("rejects altered %s", (field, value) => {
    const source = packageManifest();
    const result = runPackageCheck("validatePackageIdentity", source, {
      ...source,
      [field as string]: value,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).not.toBe("");
  });
});
