import { describe, expect, it } from "vitest";
import { packageManifest, runImportCheck } from "./helpers/package-artifacts";

const check = (manifest: object, content: string, path = "dist/index.js") =>
  runImportCheck("validatePackageImports", manifest, path, content);

describe("packed import ownership", () => {
  it("matches scoped packages, peer subpaths and repeated roots", () => {
    const manifest = packageManifest("react");
    manifest.dependencies["@crucialy-rich/core"] = "^0.1.0";
    const result = check(
      manifest,
      `
      import "react/jsx-runtime";
      import "react";
      import "@crucialy-rich/core/package.json";
      import "react-dom/server";
    `,
    );
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([
      "@crucialy-rich/core",
      "react",
      "react-dom",
    ]);
  });
  it.each(["missing", "dev", "optional", "optional peer", "optional override"])(
    "rejects a non-required direct dependency (%s)",
    (kind) => {
      const source = packageManifest("react");
      if (kind === "dev") source.devDependencies.marked = "18.0.13";
      if (kind === "optional" || kind === "optional override")
        source.optionalDependencies = { marked: "18.0.13" };
      if (kind === "optional override") source.dependencies.marked = "18.0.13";
      if (kind === "optional peer") {
        source.peerDependencies.marked = "*";
        source.peerDependenciesMeta = { marked: { optional: true } };
      }
      const result = check(source, 'import "marked";');
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("@crucialy-rich/react dist/index.js");
      expect(result.stderr).toContain("必需依赖：marked");
    },
  );
  it("rejects type dependencies borrowed from another package", () => {
    const result = check(
      packageManifest(),
      'export type A = import("react").ReactNode;',
      "dist/index.d.ts",
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("@crucialy-rich/core dist/index.d.ts");
    expect(result.stderr).toContain("必需依赖：react");
  });
  it.each([
    "../src/x.js",
    "react/../bad",
    "react//bad",
    "react/%2e",
    "node:fs",
    "fs",
    "@scope",
    "https://other/lib",
  ])("rejects unsupported single-bundle references: %s", (specifier) => {
    const result = check(
      packageManifest("react"),
      `import ${JSON.stringify(specifier)};`,
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("不支持的模块引用");
  });
});
