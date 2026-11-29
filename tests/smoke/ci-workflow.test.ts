import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const workflow = parse(
  readFileSync(new URL("../../.github/workflows/ci.yml", import.meta.url), "utf8"),
);
const job = workflow.jobs.quality;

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
