import { describe, expect, it } from "vitest";
import { createCandidateFixture } from "./helpers/release-candidate";

describe("candidate internal dependency diagnostics", () => {
  it.each([
    ["react", "dependencies", "core", undefined],
    ["react", "dependencies", "core", "^99.0.0"],
    ["react", "optionalDependencies", "core", "workspace:^"],
    ["core", "dependencies", "react", "workspace:^"],
    ["core", "peerDependencies", "core", "*"],
  ] as const)(
    "rejects %s %s on %s at %s before packing",
    (owner, section, target, range) => {
      const fixture = createCandidateFixture();
      try {
        const path = `packages/${owner}/package.json`;
        const manifest = JSON.parse(fixture.read(path));
        const dependency = `@crucialy-rich/${target}`;
        manifest[section] = { ...manifest[section], [dependency]: range };
        const source = JSON.stringify(manifest);
        fixture.write(path, source);
        const result = fixture.run();
        expect(result.status).toBe(1);
        expect(result.stderr).toContain("候选资料不一致");
        expect(result.stderr).toContain(section);
        expect(result.stderr).toContain(dependency);
        expect(result.stdout).not.toContain("检查通过");
        expect(fixture.read(path)).toBe(source);
      } finally {
        fixture.cleanup();
      }
    },
  );
});
