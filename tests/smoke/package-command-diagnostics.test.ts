import { describe, expect, it } from "vitest";
import { runPackageCheck } from "./helpers/package-artifacts";

describe("package verification subprocess diagnostics", () => {
  it("returns successful stdout as text", () => {
    const result = runPackageCheck("runVerificationStep", "成功", process.execPath, [
      "-e",
      "process.stdout.write('ok')",
    ]);
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toBe("ok");
  });
  it("keeps stage name, exit status and both output streams without Buffer dumps", () => {
    const result = runPackageCheck(
      "runVerificationStep",
      "类型夹具",
      process.execPath,
      [
        "-e",
        "process.stdout.write('stdout-marker'); process.stderr.write('stderr-marker'); process.exit(7)",
      ],
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("类型夹具失败（7）");
    expect(result.stderr).toContain("stdout-marker");
    expect(result.stderr).toContain("stderr-marker");
    expect(result.stderr).not.toContain("Buffer(");
  });
  it("identifies a missing executable", () => {
    const result = runPackageCheck(
      "runVerificationStep",
      "打包工具",
      "rich-no-such-executable",
      [],
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("打包工具失败（ENOENT）");
  });
  it("identifies a timed out child and does not report success", () => {
    const result = runPackageCheck(
      "runVerificationStep",
      "超时夹具",
      process.execPath,
      ["-e", "setTimeout(() => {}, 5000)"],
      { timeout: 50 },
    );
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("超时夹具失败（ETIMEDOUT）");
  });
});
