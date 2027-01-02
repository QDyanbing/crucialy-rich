import { describe, expect, it } from "vitest";
import { runImportCheck } from "./helpers/package-artifacts";

const collect = (source: string) =>
  runImportCheck("collectPackageSpecifiers", "dist/index.js", source);

describe("runtime module discovery", () => {
  it("collects ESM dependencies once, including nested literal imports", () => {
    const result = collect(`
      import "side-effect";
      import { jsx } from "react/jsx-runtime";
      import { jsxs } from "react/jsx-runtime";
      export { value } from "@scope/core";
      export * from "shared";
      export * as api from "api";
      export const load = () => import("lazy");
      const again = import(\`shared\`);
    `);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([
      "side-effect",
      "react/jsx-runtime",
      "@scope/core",
      "shared",
      "api",
      "lazy",
    ]);
  });

  it("ignores comments, text, local exports and ordinary object methods", () => {
    const result = collect(`
      // import "comment"
      const label = 'export * from "example"';
      export { label };
      api.import("method");
      api.require("method");
      console.log(import.meta.url);
    `);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([]);
  });

  it.each([
    ["import(name)", "字面量"],
    ["import(`lib/${name}`)", "字面量"],
    ['require("lib")', "CommonJS"],
    ['import { broken from "lib"', "语法错误"],
    ["  ", "不能为空"],
  ])("fails closed for %s", (source, message) => {
    const result = collect(source);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("dist/index.js");
    expect(result.stderr).toContain(message);
  });
});
