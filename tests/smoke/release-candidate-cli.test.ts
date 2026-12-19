import { rmSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createCandidateFixture,
  invokeReleaseCheck,
} from "./helpers/release-candidate";

describe("release candidate CLI", () => {
  it("checks a path with spaces without rewriting any input", () => {
    const fixture = createCandidateFixture();
    try {
      const before = fixture.files.map((path) => fixture.read(path));
      const result = fixture.run();
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("0.1.0，3 份包清单，4 份文档");
      expect(fixture.files.map((path) => fixture.read(path))).toEqual(before);
    } finally {
      fixture.cleanup();
    }
  });
  it("returns one for inconsistent content without rewriting the invalid input", () => {
    const fixture = createCandidateFixture();
    try {
      const path = "packages/core/README.md";
      const source = fixture.read(path).replace("@^0.1.0", "@^0.0.0");
      fixture.write(path, source);
      const result = fixture.run();
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("README安装命令与候选不一致");
      expect(result.stderr).not.toContain("at file:");
      expect(fixture.read(path)).toBe(source);
    } finally {
      fixture.cleanup();
    }
  });
  it.each(["json", "missing"])(
    "returns two for unreadable metadata or documents (%s)",
    (kind) => {
      const fixture = createCandidateFixture();
      try {
        if (kind === "json") fixture.write("package.json", "{broken");
        else rmSync(join(fixture.root, "SECURITY.md"));
        expect(fixture.run().status).toBe(2);
      } finally {
        fixture.cleanup();
      }
    },
  );
  it.each([
    ["--unknown"],
    ["--root"],
    ["--root", "--help"],
    ["--root", "a", "--root", "b"],
  ])("rejects malformed options %j", (...args) => {
    const result = invokeReleaseCheck(args);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("用法：");
  });
  it("resolves the draft path from the aligned candidate version", () => {
    const fixture = createCandidateFixture();
    try {
      for (const path of fixture.files.filter((path) =>
        path.endsWith("package.json"),
      )) {
        const manifest = JSON.parse(fixture.read(path));
        fixture.write(path, JSON.stringify({ ...manifest, version: "0.2.0" }));
      }
      const result = fixture.run();
      expect(result.status).toBe(2);
      expect(result.stderr).toContain("0.2.0.md");
    } finally {
      fixture.cleanup();
    }
  });
  it("uses the script repository by default even from another cwd", () => {
    const fixture = createCandidateFixture();
    try {
      fixture.write("package.json", "invalid");
      expect(invokeReleaseCheck([], fixture.root).status).toBe(0);
    } finally {
      fixture.cleanup();
    }
  });
  it("prints help without requiring a candidate checkout", () => {
    expect(invokeReleaseCheck(["--help"]).status).toBe(0);
  });
});
