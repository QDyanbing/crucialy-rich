import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { candidate, runCandidateCheck } from "./helpers/release-candidate";

const note = readFileSync(
  new URL("../../docs/release-notes/0.1.0.md", import.meta.url),
  "utf8",
);
const readme = readFileSync(
  new URL("../../packages/react/README.md", import.meta.url),
  "utf8",
);
const bounded = "'react@>=18 <20' 'react-dom@>=18 <20'";
describe("bounded peer installation examples", () => {
  it.each(["note", "readme"])("rejects unbounded runtime names in %s", (kind) => {
    const source = (kind === "note" ? note : readme).replace(
      bounded,
      "react react-dom",
    );
    const args = kind === "note" ? [candidate, source] : [candidate, "react", source];
    expect(
      runCandidateCheck(
        kind === "note" ? "validateReleaseNote" : "validatePackageReadme",
        ...args,
      ).status,
    ).toBe(1);
  });
  it.each(["'react@>=18 <21' 'react-dom@>=18 <20'", "'react@>=18 <20' react-dom"])(
    "rejects partially or incorrectly bounded peers %s",
    (replacement) => {
      expect(
        runCandidateCheck(
          "validateReleaseNote",
          candidate,
          note.replace(bounded, replacement),
        ).status,
      ).toBe(1);
    },
  );
  it("follows changed candidate ranges rather than pinning the checker to 18/19", () => {
    const changed = {
      ...candidate,
      peers: { react: ">=19 <20", "react-dom": ">=19 <20" },
    };
    expect(runCandidateCheck("validateReleaseNote", changed, note).status).toBe(1);
    const source = note.replace(bounded, "'react@>=19 <20' 'react-dom@>=19 <20'");
    expect(runCandidateCheck("validateReleaseNote", changed, source).status).toBe(0);
  });
});
