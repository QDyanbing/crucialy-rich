import { describe, expect, it } from "vitest";
import { runInstallGuard } from "./helpers/install-guard";

describe("installation Node version guard", () => {
  it.each(["22.14.0", "22.14.1", "22.99.0"])("accepts stable %s", (version) => {
    const result = runInstallGuard(version);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  });

  it.each([
    "22.13.9",
    "23.0.0",
    "24.0.0",
    "22.14.0-rc.1",
    "22.14.0garbage",
    "22.14.0.1",
    "22.014.0",
    "22.14",
    "",
  ])("rejects unsupported or malformed %s", (version) => {
    const result = runInstallGuard(version);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Node.js must satisfy >=22.14.0 <23");
  });
});
