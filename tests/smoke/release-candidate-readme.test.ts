import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { candidate, runCandidateCheck } from "./helpers/release-candidate";

const readme = (name: string) =>
  readFileSync(new URL(`../../packages/${name}/README.md`, import.meta.url), "utf8");
describe("package README candidate alignment", () => {
  it.each(["core", "react"])("accepts the actual %s README", (name) => {
    expect(
      runCandidateCheck("validatePackageReadme", candidate, name, readme(name)).status,
    ).toBe(0);
  });
  it.each(["core", "react"])("rejects the wrong %s identity", (name) => {
    expect(
      runCandidateCheck(
        "validatePackageReadme",
        candidate,
        name,
        readme(name).replace(`# @crucialy-rich/${name}`, "# wrong"),
      ).status,
    ).toBe(1);
  });
  it.each(["core", "react"])("rejects stale %s install versions", (name) => {
    expect(
      runCandidateCheck(
        "validatePackageReadme",
        candidate,
        name,
        readme(name).replaceAll("@^0.1.0", "@^0.0.0"),
      ).status,
    ).toBe(1);
  });
  it("also checks the explicit core dependency in the React example", () => {
    expect(
      runCandidateCheck(
        "validatePackageReadme",
        candidate,
        "react",
        readme("react").replace("core@^0.1.0", "core@^0.0.0"),
      ).status,
    ).toBe(1);
  });
  it("does not accept an unrelated package name", () => {
    expect(
      runCandidateCheck("validatePackageReadme", candidate, "other", readme("core"))
        .status,
    ).toBe(1);
  });
});
