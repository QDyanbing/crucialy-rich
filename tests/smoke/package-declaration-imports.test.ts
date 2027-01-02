import { describe, expect, it } from "vitest";
import { runImportCheck } from "./helpers/package-artifacts";

const collect = (source: string) =>
  runImportCheck("collectPackageSpecifiers", "dist/index.d.ts", source);

describe("declaration module discovery", () => {
  it("includes type-only references, queries, aliases and module augmentations", () => {
    const result = collect(`
      import type { A } from "@scope/types";
      export type { B } from "api/types";
      import library = require("legacy");
      export type Model = import("data").Model;
      export type Factory = typeof import("factory").create;
      declare module "augmented" { interface Params { data: A; } }
      export declare namespace Local { type Value = A; }
    `);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([
      "@scope/types",
      "api/types",
      "legacy",
      "data",
      "factory",
      "augmented",
    ]);
  });
  it("does not mistake an ambient module definition for an augmentation", () => {
    const result = collect('declare module "provided" { export type Value = string; }');
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([]);
  });
  it.each(['path="./extra.d.ts"', 'types="node"'])(
    "rejects untracked references: %s",
    (directive) => {
      const result = collect(`/// <reference ${directive} />\nexport {};`);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("三斜线");
    },
  );
  it("keeps standard library directives separate from package dependencies", () => {
    const result = collect(
      '/// <reference lib="dom" />\nexport type Element = HTMLElement;',
    );
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([]);
  });
});
