import { describe, expect, it } from "vitest";
import { runInstallGuard } from "./helpers/install-guard";

describe("installation package manager guard", () => {
  it.each([
    "pnpm/8.6.11",
    "pnpm/8.6.12 npm/? node/v22.14.0 darwin arm64",
    "pnpm/8.99.0 npm/? node/v22.14.0 linux x64",
    "  pnpm/8.6.11  npm/?  ",
  ])("accepts the leading supported pnpm token: %s", (agent) => {
    const result = runInstallGuard("22.14.0", agent);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
  });

  it.each([
    "pnpm/8.6.10",
    "pnpm/9.0.0",
    "pnpm/8.6.11-rc.1",
    "pnpm/8.6.11garbage",
    "pnpm/8.6.11.0",
    "pnpm/08.6.11",
  ])("rejects unsupported pnpm versions: %s", (agent) => {
    const result = runInstallGuard("22.14.0", agent);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("pnpm must satisfy >=8.6.11 <9");
  });

  it.each([
    "",
    "npm/10.0.0",
    "yarn/1.22.0",
    "notpnpm/8.6.11",
    "npm/10.0.0 pnpm/8.6.11",
    "pnpm/v8.6.11",
  ])("rejects other or missing package managers: %s", (agent) => {
    const result = runInstallGuard("22.14.0", agent);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Install dependencies with pnpm");
  });
});
