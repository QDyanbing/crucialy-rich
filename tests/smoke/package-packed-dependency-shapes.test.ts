import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

const invalid = ["dependencies", "optionalDependencies", "peerDependencies"].flatMap(
  (section) => [null, ["1.0.0"], "1.0.0"].map((value) => ({ section, value })),
);
describe("packed dependency section and range integrity", () => {
  it.each(invalid)(
    "rejects malformed $section on either or both sides: $value",
    ({ section, value }) => {
      for (const side of ["source", "packed", "both"]) {
        const source = packageManifest();
        const packed = structuredClone(source);
        if (side !== "packed") source[section] = value;
        if (side !== "source") packed[section] = value;
        const result = runPackageCheck(
          "validatePackedDependencies",
          source,
          packed,
          source.version,
        );
        expect(result.status).toBe(1);
        expect(result.stderr).toContain(`${section} 必须是对象`);
      }
    },
  );
  it.each(["", " \t", "latest", "file:../fixture"])(
    "rejects matching invalid specs on both sides %j",
    (range) => {
      const source = packageManifest();
      source.dependencies = { example: range };
      expect(
        runPackageCheck(
          "validatePackedDependencies",
          source,
          structuredClone(source),
          source.version,
        ).status,
      ).toBe(1);
    },
  );
  it("keeps omitted and empty optional sections equivalent", () => {
    const source = packageManifest();
    const packed = {
      ...structuredClone(source),
      optionalDependencies: {},
      peerDependencies: {},
    };
    expect(
      runPackageCheck("validatePackedDependencies", source, packed, source.version)
        .status,
    ).toBe(0);
  });
  it("does not confuse an explicit valid wildcard with blank input", () => {
    const source = packageManifest();
    source.dependencies = { example: "*" };
    expect(
      runPackageCheck(
        "validatePackedDependencies",
        source,
        structuredClone(source),
        source.version,
      ).status,
    ).toBe(0);
  });
});
