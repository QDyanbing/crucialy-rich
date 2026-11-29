import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parse } from "yaml";

const readManifest = (path: string) =>
  JSON.parse(
    readFileSync(new URL(`../../${path}/package.json`, import.meta.url), "utf8"),
  );

describe("workspace scaffold", () => {
  it("includes application and library directories in the actual workspace", () => {
    const workspace = parse(
      readFileSync(new URL("../../pnpm-workspace.yaml", import.meta.url), "utf8"),
    );
    expect(workspace.packages.sort()).toEqual(["apps/*", "packages/*"]);
  });

  it.each([
    ["packages/core", "@crucialy-rich/core"],
    ["packages/react", "@crucialy-rich/react"],
    ["apps/demo", "@crucialy-rich/demo"],
  ])("checks the actual manifest for %s", (path, name) => {
    const manifest = readManifest(path);
    expect(manifest.name).toBe(name);
    expect(manifest.type).toBe("module");
    expect(manifest.scripts.build).toEqual(expect.any(String));
    expect(manifest.scripts.typecheck).toEqual(expect.any(String));
  });

  it("keeps Demo private and connected to both local packages", () => {
    const manifest = readManifest("apps/demo");
    expect(manifest.private).toBe(true);
    expect(manifest.dependencies["@crucialy-rich/core"]).toBe("workspace:*");
    expect(manifest.dependencies["@crucialy-rich/react"]).toBe("workspace:*");
  });

  it("keeps React connected to the local kernel", () => {
    const manifest = readManifest("packages/react");
    expect(manifest.dependencies["@crucialy-rich/core"]).toBe("workspace:^");
  });
});
