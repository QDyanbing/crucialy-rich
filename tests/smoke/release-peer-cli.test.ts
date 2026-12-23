import { describe, expect, it } from "vitest";
import { createCandidateFixture } from "./helpers/release-candidate";

describe("release CLI peer contract diagnostics", () => {
  it("reports both required ranges from the actual declaration", () => {
    const fixture = createCandidateFixture();
    try {
      const result = fixture.run();
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("react >=18 <20；react-dom >=18 <20（均为必需）");
    } finally {
      fixture.cleanup();
    }
  });
  it.each(["changed", "optional", "invalid"])(
    "fails closed on peer-only drift without changing the package version (%s)",
    (kind) => {
      const fixture = createCandidateFixture();
      try {
        const path = "packages/react/package.json";
        const manifest = JSON.parse(fixture.read(path));
        if (kind === "changed")
          manifest.peerDependencies = { react: ">=19 <20", "react-dom": ">=19 <20" };
        if (kind === "optional")
          manifest.peerDependenciesMeta = { react: { optional: true } };
        if (kind === "invalid") manifest.peerDependencies.react = "latest";
        const source = JSON.stringify(manifest);
        fixture.write(path, source);
        const result = fixture.run();
        expect(result.status).toBe(1);
        expect(result.stdout).not.toContain("候选资料检查通过");
        expect(result.stderr).toContain(
          kind === "changed"
            ? "安装命令与候选不一致"
            : kind === "optional"
              ? "不能标记 optional"
              : "registry semver",
        );
        expect(fixture.read(path)).toBe(source);
      } finally {
        fixture.cleanup();
      }
    },
  );
});
