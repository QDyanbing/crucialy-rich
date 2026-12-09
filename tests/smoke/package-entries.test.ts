import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

const files = ["dist/index.js", "dist/index.d.ts"];
describe("packed package entry points", () => {
  it.each(["development", "browser", "require", "node"])(
    "rejects an unverified root export condition %s",
    (condition) => {
      const manifest = packageManifest();
      manifest.exports["."] = {
        types: manifest.types,
        [condition]: "./src/index.ts",
        import: manifest.main,
        default: manifest.main,
      };
      const result = runPackageCheck("validatePackageEntries", manifest, files);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("根 exports 条件及顺序");
    },
  );

  it.each([
    { order: ["types", "default", "import"] },
    { order: ["import", "types", "default"] },
  ])("rejects reordered conditions %j", ({ order }) => {
    const manifest = packageManifest();
    const original = manifest.exports["."];
    manifest.exports["."] = Object.fromEntries(
      order.map((key) => [key, original[key]]),
    );
    const result = runPackageCheck("validatePackageEntries", manifest, files);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("根 exports 条件及顺序");
  });

  it.each(["core", "react"])("finds every %s export in the archive", (name) => {
    expect(
      runPackageCheck("validatePackageEntries", packageManifest(name), files).status,
    ).toBe(0);
  });

  it.each([
    "/tmp/index.js",
    "../index.js",
    "./dist/../../index.js",
    "./dist/%2e%2e/index.js",
    "./dist/index.js?raw=1",
    "./dist\\index.js",
  ])("rejects unsafe entry %s", (path) => {
    const manifest = packageManifest();
    manifest.main =
      manifest.module =
      manifest.exports["."].import =
      manifest.exports["."].default =
        path;
    expect(
      runPackageCheck("validatePackageEntries", manifest, [path.slice(2), ...files])
        .status,
    ).toBe(1);
  });

  it("rejects missing declarations and mismatched runtime conditions", () => {
    const manifest = packageManifest();
    expect(
      runPackageCheck("validatePackageEntries", manifest, ["dist/index.js"]).status,
    ).toBe(1);
    manifest.exports["."].default = "./dist/other.js";
    expect(runPackageCheck("validatePackageEntries", manifest, files).status).toBe(1);
  });

  it("rejects accidental source subpath exposure", () => {
    const manifest = packageManifest();
    manifest.exports["./src/*"] = "./src/*";
    expect(runPackageCheck("validatePackageEntries", manifest, files).status).toBe(1);
  });
});
