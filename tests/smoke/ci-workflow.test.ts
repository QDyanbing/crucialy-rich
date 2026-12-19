import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const workflow = parse(
  readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8"),
);
const job = workflow.jobs.quality;
const manifest = JSON.parse(
  readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
);

describe("CI compatibility and quality gates", () => {
  it("validates release candidate documents once through the shared local and CI chain", () => {
    expect(manifest.scripts["check:release"]).toBe("node ./scripts/check-release.mjs");
    const commands = manifest.scripts.check.split(" && ");
    expect(
      commands.filter((command: string) => command === "pnpm check:release"),
    ).toHaveLength(1);
    expect(commands.indexOf("pnpm check:release")).toBeLessThan(
      commands.indexOf("pnpm lint"),
    );
    expect(job.steps.some((step: { run?: string }) => step.run === "pnpm check")).toBe(
      true,
    );
  });
  it("validates changelog structure exactly once before lint in local and CI checks", () => {
    expect(manifest.scripts["check:changelog"]).toBe(
      "node ./scripts/check-changelog.mjs",
    );
    const commands = manifest.scripts.check.split(" && ");
    expect(
      commands.filter((command: string) => command === "pnpm check:changelog"),
    ).toHaveLength(1);
    expect(commands.indexOf("pnpm check:changelog")).toBeLessThan(
      commands.indexOf("pnpm lint"),
    );
    expect(job.steps.some((step: { run?: string }) => step.run === "pnpm check")).toBe(
      true,
    );
  });
  it("checks event commit messages after dependency installation with complete history", () => {
    expect(manifest.scripts["check:commits"]).toBe("node ./scripts/check-commits.mjs");
    const checkout = job.steps.find(
      (step: { name: string }) => step.name === "Checkout",
    );
    expect(checkout.with["fetch-depth"]).toBe(0);
    const commands = job.steps.map((step: { run?: string }) => step.run);
    const commits = commands.indexOf("pnpm check:commits --fetch-missing");
    expect(commits).toBeGreaterThan(commands.indexOf("pnpm install --frozen-lockfile"));
    expect(commits).toBeLessThan(commands.indexOf("pnpm check"));
    expect(job.steps[commits].if).toBeUndefined();
  });

  it("runs documentation validation through the same local and CI check chain", () => {
    expect(manifest.scripts["check:docs"]).toBe("node ./scripts/check-docs.mjs");
    expect(manifest.scripts["test:tarballs"]).toBe(
      "node ./scripts/verify-package-tarballs.mjs",
    );
    expect(manifest.scripts["check:all"]).toBe("pnpm check && pnpm test:e2e");
    expect(
      manifest.scripts.check
        .split(" && ")
        .filter((command: string) => command === "pnpm check:docs"),
    ).toHaveLength(1);
  });

  it("pins the Playwright-compatible runner and scopes both cache keys", () => {
    expect(job["runs-on"]).toBe("ubuntu-24.04");
    expect(manifest.devDependencies["@playwright/test"]).toBe("1.52.0");
    const cache = job.steps.find(
      (step: { name: string }) => step.name === "Cache Playwright browsers",
    );
    const prefix = "${{ runner.os }}-${{ runner.arch }}-ubuntu-24.04-playwright-";
    expect(cache.with.key).toBe(prefix + "${{ hashFiles('pnpm-lock.yaml') }}");
    expect(cache.with["restore-keys"].trim()).toBe(prefix);
  });

  it("keeps CI runtime pins aligned with Volta and uses a frozen lockfile", () => {
    const node = job.steps.find(
      (step: { name: string }) => step.name === "Setup Node.js",
    );
    const pnpm = job.steps.find((step: { name: string }) => step.name === "Setup pnpm");
    expect(String(node.with["node-version"])).toBe(manifest.volta.node);
    expect(String(pnpm.with.version)).toBe(manifest.volta.pnpm);
    expect(pnpm.with.run_install).toBe(false);
    expect(
      job.steps.find((step: { name: string }) => step.name === "Install dependencies")
        .run,
    ).toBe("pnpm install --frozen-lockfile");
  });

  it("keeps system dependency installation even when browser cache hits", () => {
    const browser = job.steps.find(
      (step: { name: string }) => step.name === "Install Playwright Chromium",
    );
    expect(browser.run).toBe("pnpm exec playwright install --with-deps chromium");
    expect(browser.if).toBeUndefined();
  });

  it("does not bypass checks and keeps browser installation before e2e", () => {
    const commands = job.steps.map((step: { run?: string }) => step.run);
    const checks = commands.indexOf("pnpm check");
    const browser = commands.indexOf(
      "pnpm exec playwright install --with-deps chromium",
    );
    const e2e = commands.indexOf("pnpm test:e2e");
    expect(checks).toBeGreaterThan(-1);
    expect(browser).toBeGreaterThan(checks);
    expect(e2e).toBeGreaterThan(browser);
    expect(job["continue-on-error"]).not.toBe(true);
    expect(
      job.steps.every(
        (step: { "continue-on-error"?: boolean }) => !step["continue-on-error"],
      ),
    ).toBe(true);
    expect(manifest.scripts.check.split(" && ")).toEqual([
      "pnpm format:check",
      "pnpm check:docs",
      "pnpm check:changelog",
      "pnpm check:release",
      "pnpm lint",
      "pnpm typecheck",
      "pnpm typecheck:packages",
      "pnpm test",
      "pnpm build",
      "pnpm test:packages",
      "pnpm test:tarballs",
    ]);
  });

  it("runs on pushes and pull requests with read-only repository access", () => {
    expect(Object.keys(workflow.on).sort()).toEqual(["pull_request", "push"]);
    expect(workflow.permissions).toEqual({ contents: "read" });
  });
});

describe("CI evidence and execution policy", () => {
  it("bounds the job and report upload duration", () => {
    expect(job["timeout-minutes"]).toBe(45);
    const upload = job.steps.find(
      (step: { name: string }) => step.name === "Upload Playwright evidence",
    );
    expect(upload["timeout-minutes"]).toBe(5);
  });

  it("uploads browser evidence after success or failure, excluding canceled or skipped runs", () => {
    const e2e = job.steps.find((step: { id?: string }) => step.id === "e2e");
    expect(e2e.run).toBe("pnpm test:e2e");
    const upload = job.steps.find(
      (step: { name: string }) => step.name === "Upload Playwright evidence",
    );
    expect(upload.if).toBe(
      "${{ !cancelled() && (steps.e2e.outcome == 'success' || steps.e2e.outcome == 'failure') }}",
    );
    expect(upload.uses).toBe("actions/upload-artifact@v7");
    expect(job.steps.indexOf(upload)).toBeGreaterThan(job.steps.indexOf(e2e));
  });

  it("retains only browser reports and test evidence for seven days", () => {
    const upload = job.steps.find(
      (step: { name: string }) => step.name === "Upload Playwright evidence",
    );
    expect(upload.with.path.trim().split("\n")).toEqual([
      "playwright-report/",
      "test-results/",
    ]);
    expect(upload.with["retention-days"]).toBe(7);
    expect(upload.with["if-no-files-found"]).toBe("warn");
    expect(upload.with["include-hidden-files"]).not.toBe(true);
  });
});
