import { describe, expect, it } from "vitest";
import { archiveEntries, runPackageCheck } from "./helpers/package-artifacts";

describe("tarball inventory policy", () => {
  it("accepts the pnpm dot-slash alias only when header sizes match", () => {
    const entries = archiveEntries().map((entry) => ({
      ...entry,
      path: entry.path.replace("package/", "package/./"),
    }));
    expect(runPackageCheck("validateArchiveEntries", entries).status).toBe(0);
    expect(
      runPackageCheck("validateArchiveEntries", [...entries, archiveEntries()[0]])
        .status,
    ).toBe(0);
    expect(
      runPackageCheck("validateArchiveEntries", [
        ...entries,
        archiveEntries()[0],
        entries[0],
      ]).status,
    ).toBe(1);
    entries[0]!.size = 2;
    expect(
      runPackageCheck("validateArchiveEntries", [...entries, archiveEntries()[0]])
        .status,
    ).toBe(1);
  });

  it("requires only the six public package files", () => {
    expect(runPackageCheck("validateArchiveEntries", archiveEntries()).status).toBe(0);
  });
  it.each([
    "package/src/index.ts",
    "package/.env",
    "package/node_modules/x.js",
    "../outside",
    "/outside",
    "package/dist/../../outside",
  ])("rejects unexpected path %s", (path) => {
    expect(
      runPackageCheck("validateArchiveEntries", [
        ...archiveEntries(),
        { path, type: "File", size: 1 },
      ]).status,
    ).toBe(1);
  });
  it.each(["SymbolicLink", "Link", "FIFO"])("rejects %s entries", (type) => {
    const entries = archiveEntries();
    entries[0]!.type = type;
    expect(runPackageCheck("validateArchiveEntries", entries).status).toBe(1);
  });
  it("rejects missing and duplicate paths", () => {
    const entries = archiveEntries();
    expect(runPackageCheck("validateArchiveEntries", entries.slice(1)).status).toBe(1);
    expect(
      runPackageCheck("validateArchiveEntries", [...entries, entries[0]]).status,
    ).toBe(1);
  });
  it("bounds per-entry and total uncompressed size", () => {
    const entries = archiveEntries();
    entries[0]!.size = 9 * 1024 * 1024;
    expect(runPackageCheck("validateArchiveEntries", entries).status).toBe(1);
    for (const entry of entries) entry.size = 6 * 1024 * 1024;
    expect(runPackageCheck("validateArchiveEntries", entries).status).toBe(1);
  });
});
