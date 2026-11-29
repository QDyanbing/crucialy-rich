import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runInstallGuard } from "./helpers/install-guard";

const read = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const manifest = JSON.parse(read("package.json"));

describe("toolchain configuration alignment", () => {
  it("keeps packageManager and Volta on the same pnpm pin", () => {
    expect(manifest.packageManager).toBe(`pnpm@${manifest.volta.pnpm}`);
    const result = runInstallGuard(manifest.volta.node, `pnpm/${manifest.volta.pnpm}`);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
  });

  it.each(["core", "react"])("keeps %s on the workspace Node range", (name) => {
    const packageManifest = JSON.parse(read(`packages/${name}/package.json`));
    expect(packageManifest.engines.node).toBe(manifest.engines.node);
  });

  it("retains strict installation and exact dependency defaults", () => {
    const settings = read(".npmrc")
      .split(/\r?\n/)
      .map((line) => line.trim());
    expect(settings).toEqual(
      expect.arrayContaining([
        "engine-strict=true",
        "package-manager-strict=true",
        "save-exact=true",
        "auto-install-peers=false",
      ]),
    );
  });

  it("runs the installation guard before dependency installation", () => {
    expect(manifest.scripts.preinstall).toBe(
      "node ./scripts/verify-package-manager.mjs",
    );
  });
});
