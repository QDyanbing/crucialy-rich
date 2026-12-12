import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, symlinkSync } from "node:fs";
import { basename, dirname, join, posix } from "node:path";
import { describe, expect, it } from "vitest";
import { cleanTargets, createCleanFixture } from "./helpers/clean-fixture";

describe("cleanup workspace integration", () => {
  it("removes generated trees containing links without following their external targets", () => {
    const fixture = createCleanFixture();
    const outside = createCleanFixture();
    try {
      fixture.write("packages/core/dist/index.js");
      const sentinel = outside.write("nested/sentinel.txt", "outside");
      symlinkSync(
        dirname(sentinel),
        join(fixture.root, "packages/core/dist/linked"),
        "dir",
      );
      expect(fixture.run().status).toBe(0);
      expect(existsSync(join(fixture.root, "packages/core/dist"))).toBe(false);
      expect(readFileSync(sentinel, "utf8")).toBe("outside");
    } finally {
      fixture.cleanup();
      outside.cleanup();
    }
  });

  it("anchors execution through a workspace alias without cleaning the caller's outputs", () => {
    const fixture = createCleanFixture();
    const caller = createCleanFixture();
    try {
      fixture.write("coverage/output.txt");
      const sentinel = caller.write("coverage/output.txt", "caller");
      const alias = join(caller.root, "workspace-alias");
      symlinkSync(fixture.root, alias, "dir");
      const result = spawnSync(process.execPath, [join(alias, "scripts/clean.mjs")], {
        cwd: caller.root,
        encoding: "utf8",
        timeout: 10_000,
      });
      expect(result.status).toBe(0);
      expect(existsSync(join(fixture.root, "coverage"))).toBe(false);
      expect(readFileSync(sentinel, "utf8")).toBe("caller");
    } finally {
      caller.cleanup();
      fixture.cleanup();
    }
  });

  it("covers library entry directories and the actual Demo declaration output", () => {
    for (const path of ["packages/core", "packages/react"]) {
      const manifest = JSON.parse(
        readFileSync(new URL(`../../${path}/package.json`, import.meta.url), "utf8"),
      );
      expect(cleanTargets).toContain(posix.join(path, posix.dirname(manifest.main)));
      expect(cleanTargets).toContain(posix.join(path, posix.dirname(manifest.types)));
    }
    const demo = JSON.parse(
      readFileSync(new URL("../../apps/demo/tsconfig.json", import.meta.url), "utf8"),
    );
    expect(cleanTargets).toContain(
      posix.join("apps/demo", demo.compilerOptions.outDir),
    );
  });

  it("keeps all fixed cleanup output names covered by Git ignore rules", () => {
    const patterns = readFileSync(
      new URL("../../.gitignore", import.meta.url),
      "utf8",
    ).split(/\r?\n/);
    for (const path of cleanTargets) expect(patterns).toContain(`${basename(path)}/`);
    const manifest = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    );
    expect(manifest.scripts.clean).toBe("node ./scripts/clean.mjs");
    expect(manifest.scripts.check).not.toContain("pnpm clean");
  });
});
