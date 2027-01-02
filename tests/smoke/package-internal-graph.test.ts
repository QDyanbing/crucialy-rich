import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

const cases = ["core", "react"].flatMap((owner) =>
  ["core", "react"].flatMap((target) =>
    ["dependencies", "peerDependencies", "optionalDependencies"]
      .filter(
        (section) =>
          !(owner === "react" && target === "core" && section === "dependencies"),
      )
      .map((section) => ({ owner, target: `@crucialy-rich/${target}`, section })),
  ),
);

describe("public package dependency direction", () => {
  it.each(cases)(
    "rejects $owner -> $target in $section",
    ({ owner, target, section }) => {
      const source = packageManifest(owner);
      source[section] = { ...source[section], [target]: "^0.1.0" };
      const packed = structuredClone(source);
      if (owner === "react") packed.dependencies["@crucialy-rich/core"] = "^0.1.0";
      const result = runPackageCheck(
        "validatePackedDependencies",
        source,
        packed,
        source.version,
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(
        `${source.name} 不允许在 ${section} 中声明 ${target}`,
      );
    },
  );

  it("rejects optional overrides added only during packing", () => {
    const source = packageManifest("react");
    const packed = structuredClone(source);
    packed.dependencies["@crucialy-rich/core"] = `^${source.version}`;
    packed.optionalDependencies = { ...packed.dependencies };
    const result = runPackageCheck(
      "validatePackedDependencies",
      source,
      packed,
      source.version,
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("不允许在 optionalDependencies");
  });
});
