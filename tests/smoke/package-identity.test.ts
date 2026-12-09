import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

describe("packed package identity", () => {
  it.each([
    { engines: undefined },
    { engines: {} },
    { engines: { node: ">=24" } },
    { engines: { node: ">=22.14.0 <23", pnpm: ">=10" } },
  ])("rejects missing or altered packed engine constraints %j", ({ engines }) => {
    const source = packageManifest();
    const result = runPackageCheck("validatePackageIdentity", source, {
      ...source,
      engines,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("打包 engines 与源约束不一致");
  });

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
