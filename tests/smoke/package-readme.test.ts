import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runDocsCheck } from "./helpers/docs-check";

describe("README links without workspace documentation", () => {
  it.each(["core", "react"])(
    "keeps %s package links usable with only packed legal files",
    (name) => {
      const result = runDocsCheck({
        "README.md": readFileSync(
          new URL(`../../packages/${name}/README.md`, import.meta.url),
          "utf8",
        ),
        LICENSE: readFileSync(new URL("../../LICENSE", import.meta.url), "utf8"),
      });
      expect(result.error).toBeUndefined();
      expect(result.status).toBe(0);
    },
  );
  it.each(["../../docs/features/input.md", "../docs.md", "dist/missing.js"])(
    "rejects a package README link that relies on omitted %s",
    (path) => {
      const result = runDocsCheck({ "README.md": `[功能](${path})` });
      expect(result.status).toBe(1);
    },
  );
});
