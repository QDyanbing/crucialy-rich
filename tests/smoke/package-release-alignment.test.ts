import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

const root = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
);
describe("release candidate alignment", () => {
  it("aligns both real public manifests with the root candidate", () => {
    expect(
      runPackageCheck("validateReleaseAlignment", root, [
        packageManifest(),
        packageManifest("react"),
      ]).status,
    ).toBe(0);
  });
  it.each([
    { version: "0.0.0" },
    { engines: { node: ">=24" } },
    { license: "UNLICENSED" },
  ])("rejects drift %j", (patch) => {
    expect(
      runPackageCheck("validateReleaseAlignment", root, [
        { ...packageManifest(), ...patch },
        packageManifest("react"),
      ]).status,
    ).toBe(1);
  });
  it.each([
    { manifests: [] },
    { manifests: [packageManifest()] },
    { manifests: [packageManifest(), packageManifest()] },
  ])("rejects missing or duplicate public package sets %j", ({ manifests }) => {
    expect(runPackageCheck("validateReleaseAlignment", root, manifests).status).toBe(1);
  });
});
