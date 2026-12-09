import { mkdtemp, mkdir, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, dirname } from "node:path";
import { create, replace } from "tar";
import { describe, expect, it } from "vitest";
import { archiveEntries, runPackageCheck } from "./helpers/package-artifacts";

describe("real tarball reader", () => {
  it.each([
    "valid",
    "unexpected",
    "symlink",
    "corrupt",
    "alias",
    "conflict",
    "extra-directory",
    "duplicate-directory",
  ])("validates a %s archive without extracting it", async (kind) => {
    const root = await mkdtemp(resolve(tmpdir(), "rich-archive-test-"));
    try {
      const paths = archiveEntries().map((entry) => entry.path.slice(8));
      for (const path of paths) {
        await mkdir(dirname(resolve(root, path)), { recursive: true });
        await writeFile(resolve(root, path), "fixture");
      }
      if (kind === "unexpected") {
        paths.push(".env");
        await writeFile(resolve(root, ".env"), "fixture");
      }
      if (kind === "extra-directory") {
        await mkdir(resolve(root, "extra"));
        paths.push("extra");
      }
      if (kind === "symlink") {
        await rm(resolve(root, "LICENSE"));
        await symlink("README.md", resolve(root, "LICENSE"));
      }
      const archive = resolve(root, "package.tgz");
      await create(
        {
          file: archive,
          cwd: root,
          prefix: "package",
          gzip: !["alias", "conflict", "duplicate-directory"].includes(kind),
        },
        paths,
      );
      if (kind === "duplicate-directory") {
        for (let index = 0; index < 2; index += 1) {
          await replace(
            { file: archive, cwd: root, prefix: "package", noDirRecurse: true },
            ["dist"],
          );
        }
      }
      if (["alias", "conflict"].includes(kind)) {
        if (kind === "conflict")
          await writeFile(resolve(root, "dist/index.js"), "changed");
        await replace({ file: archive, cwd: root, prefix: "package/./" }, [
          "dist/index.js",
        ]);
      }
      if (kind === "corrupt") await writeFile(archive, "not a tar archive");
      const result = runPackageCheck("readPackageArchive", archive);
      expect(result.error).toBeUndefined();
      expect(result.status).toBe(["valid", "alias"].includes(kind) ? 0 : 1);
      if (kind === "extra-directory")
        expect(result.stderr).toContain("归档出现非发布目录");
      if (kind === "duplicate-directory")
        expect(result.stderr).toContain("归档路径重复：package/dist/");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
