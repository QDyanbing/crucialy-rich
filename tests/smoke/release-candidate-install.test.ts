import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { candidate, runCandidateCheck } from "./helpers/release-candidate";

const note = readFileSync(
  new URL("../../docs/release-notes/0.1.0.md", import.meta.url),
  "utf8",
);
describe("release note installation commands", () => {
  it.each([
    note.replace("core@^0.1.0", "core@^0.0.0"),
    note.replace("react@^0.1.0", "react@^0.0.0"),
    note.replace("pnpm add @crucialy-rich/core@^0.1.0\n", ""),
    note.replace(
      "pnpm add @crucialy-rich/core@^0.1.0",
      "pnpm add @crucialy-rich/core@^0.1.0\npnpm add @crucialy-rich/core@^0.1.0",
    ),
    note.replace("```sh", "```text"),
    `${note}\n## 安装\n\nother`,
  ])(
    "rejects stale, missing, duplicated or ambiguous install examples %#",
    (source) => {
      expect(runCandidateCheck("validateReleaseNote", candidate, source).status).toBe(
        1,
      );
    },
  );
  it("does not collect commands from unrelated sections", () => {
    const source = `${note}\n## 历史示例\n\n\x60\x60\x60sh\npnpm add @crucialy-rich/core@^0.0.0\n\x60\x60\x60`;
    expect(runCandidateCheck("validateReleaseNote", candidate, source).status).toBe(0);
  });
  it("does not treat a sample installation heading inside code as a new section", () => {
    expect(
      runCandidateCheck(
        "validateReleaseNote",
        candidate,
        `${note}\n\x60\x60\x60md\n## 安装\n\x60\x60\x60`,
      ).status,
    ).toBe(0);
  });
});
