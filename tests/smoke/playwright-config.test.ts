import { afterEach, describe, expect, it, vi } from "vitest";

async function loadConfig(ci: boolean) {
  vi.stubEnv("CI", ci ? "true" : undefined);
  vi.resetModules();
  return (await import("../../playwright.config")).default;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Playwright execution policy", () => {
  it("bounds CI concurrency and duration without allowing focused tests", async () => {
    const config = await loadConfig(true);
    expect(config.workers).toBe(2);
    expect(config.globalTimeout).toBe(20 * 60_000);
    expect(config.forbidOnly).toBe(true);
    expect(config.retries).toBe(2);
    expect(config.webServer).toMatchObject({ reuseExistingServer: false });
  });

  it("preserves local concurrency and server reuse with no automatic retries", async () => {
    const config = await loadConfig(false);
    expect(config.workers).toBeUndefined();
    expect(config.globalTimeout).toBeUndefined();
    expect(config.forbidOnly).toBe(false);
    expect(config.retries).toBe(0);
    expect(config.webServer).toMatchObject({ reuseExistingServer: true });
  });
});
