import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

describe("manifest-driven consumer dependencies", () => {
  it("includes runtime dependencies and peers, not fixture tooling or public source packages", () => {
    const core = packageManifest();
    core.devDependencies = { tar: "8.1.3" };
    const result = runPackageCheck("createConsumerDependencies", [
      core,
      packageManifest("react"),
    ]);
    expect(result.status).toBe(0);
    expect(
      JSON.parse(result.stdout).map((entry: { name: string }) => entry.name),
    ).toEqual(["marked", "parse5", "react", "react-dom"]);
  });
  it("does not add a dependency removed from the packed manifest", () => {
    const core = packageManifest();
    delete core.dependencies.parse5;
    const result = runPackageCheck("createConsumerDependencies", [core]);
    expect(result.status).toBe(0);
    expect(
      JSON.parse(result.stdout).map((entry: { name: string }) => entry.name),
    ).toEqual(["marked"]);
  });
  it("retains every owner constraint for shared dependencies", () => {
    const core = packageManifest();
    core.peerDependencies = { react: ">=18 <20" };
    const result = runPackageCheck("createConsumerDependencies", [
      core,
      packageManifest("react"),
    ]);
    expect(result.status).toBe(0);
    expect(
      JSON.parse(result.stdout).filter(
        (entry: { name: string }) => entry.name === "react",
      ),
    ).toHaveLength(2);
  });
  it("includes the selected optional dependency scenario", () => {
    const core = packageManifest();
    core.optionalDependencies = { example: "1.0.0" };
    const result = runPackageCheck("createConsumerDependencies", [core]);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toContainEqual({
      name: "example",
      range: "1.0.0",
      owner: core.name,
      section: "optionalDependencies",
    });
  });
  it.each(["../outside", "@scope/../outside", "/outside", "bad\\path"])(
    "rejects unsafe dependency names %s",
    (name) => {
      const core = packageManifest();
      core.dependencies = { [name]: "1.0.0" };
      const result = runPackageCheck("createConsumerDependencies", [core]);
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("依赖名必须是安全的包名");
    },
  );
});
