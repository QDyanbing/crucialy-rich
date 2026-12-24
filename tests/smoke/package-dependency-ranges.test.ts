import { describe, expect, it } from "vitest";
import { packageManifest, runPackageCheck } from "./helpers/package-artifacts";

const installed = { name: "react", version: "18.3.1" };
describe("non-empty registry dependency ranges", () => {
  it.each(["", " ", "\t\n", "\u00a0", null, 18])(
    "rejects empty or non-string ranges in declarations and requests %j",
    (range) => {
      const source = packageManifest();
      source.dependencies = { react: range };
      const declarations = runPackageCheck("createConsumerDependencies", [source]);
      const request = runPackageCheck(
        "validateInstalledDependency",
        { name: "react", owner: source.name, range },
        installed,
      );
      expect(declarations.status).toBe(1);
      expect(request.status).toBe(1);
      expect(declarations.stderr).toContain("依赖范围必须是非空字符串");
      expect(request.stderr).toContain("依赖范围必须是非空字符串");
    },
  );
  it.each(["latest", "file:../react", "npm:react@18", "workspace:^"])(
    "rejects unsupported external specs before dependency resolution %s",
    (range) => {
      const source = packageManifest();
      source.dependencies = { react: range };
      expect(runPackageCheck("createConsumerDependencies", [source]).status).toBe(1);
    },
  );
  it.each(["*", " >=18 <20 "])(
    "keeps explicit wildcard and non-empty whitespace-normalized ranges valid: %s",
    (range) => {
      const source = packageManifest();
      source.dependencies = { react: range };
      expect(runPackageCheck("createConsumerDependencies", [source]).status).toBe(0);
      expect(
        runPackageCheck(
          "validateInstalledDependency",
          { name: "react", owner: source.name, range },
          installed,
        ).status,
      ).toBe(0);
    },
  );
});
