import { describe, expect, it } from "vitest";
import {
  candidate,
  publicManifests,
  rootManifest,
  runCandidateCheck,
} from "./helpers/release-candidate";

describe("release candidate metadata", () => {
  it("derives the current candidate from the actual aligned manifests", () => {
    const result = runCandidateCheck(
      "createReleaseCandidate",
      rootManifest,
      publicManifests,
    );
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual(candidate);
  });
  it.each([
    { name: "other" },
    { private: false },
    { version: "0.1.0-rc.1" },
    { version: "../outside" },
    { engines: { node: "nonsense" } },
    { engines: { node: " " } },
    { license: "UNLICENSED" },
  ])("rejects invalid root metadata %j", (patch) => {
    expect(
      runCandidateCheck(
        "createReleaseCandidate",
        { ...rootManifest, ...patch },
        publicManifests,
      ).status,
    ).toBe(1);
  });
  it("reuses package alignment checks instead of accepting mismatched public versions", () => {
    expect(
      runCandidateCheck("createReleaseCandidate", rootManifest, [
        { ...publicManifests[0], version: "0.2.0" },
        publicManifests[1],
      ]).status,
    ).toBe(1);
  });
});
