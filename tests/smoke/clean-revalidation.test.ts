import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createCleanFixture } from "./helpers/clean-fixture";

describe("cleanup execution revalidation", () => {
  it.each(["ancestor", "file"])(
    "stops after one removal when a later %s changes",
    (kind) => {
      const fixture = createCleanFixture();
      const outside = createCleanFixture();
      try {
        fixture.write("apps/demo/dist/output.txt");
        fixture.write("apps/demo/dist-types/output.txt");
        const coverage = fixture.write("coverage/output.txt");
        const sentinel = outside.write("dist-types/sentinel.txt", "outside");
        const result = fixture.module(
          `
        try {
          await cleanWorkspace(root, { onRemoved() {
            if (process.argv[3] === "ancestor") {
              rmSync(join(root, "apps/demo"), { recursive: true });
              symlinkSync(process.argv[2], join(root, "apps/demo"), "dir");
            } else {
              rmSync(join(root, "apps/demo/dist-types"), { recursive: true });
              writeFileSync(join(root, "apps/demo/dist-types"), "unexpected");
            }
          }});
        } catch (error) { console.error(error.message); process.exitCode = 1; }
      `,
          [outside.root, kind],
        );
        expect(result.status).toBe(1);
        expect(result.stderr).toContain("已清理 1 个目录");
        expect(result.stderr).toContain(
          kind === "ancestor" ? "父路径是符号链接" : "目标不是目录",
        );
        expect(readFileSync(coverage, "utf8")).toBe("keep");
        expect(readFileSync(sentinel, "utf8")).toBe("outside");
      } finally {
        fixture.cleanup();
        outside.cleanup();
      }
    },
  );

  it("does not count an output that disappears before its removal", () => {
    const fixture = createCleanFixture();
    try {
      fixture.write("apps/demo/dist/output.txt");
      fixture.write("apps/demo/dist-types/output.txt");
      fixture.write("coverage/output.txt");
      const result = fixture.module(`
        const plan = await cleanWorkspace(root, { onRemoved(path) {
          if (path === "apps/demo/dist") rmSync(join(root, "apps/demo/dist-types"), { recursive: true });
        }});
        console.log(JSON.stringify(plan.removed));
      `);
      expect(result.status).toBe(0);
      expect(JSON.parse(result.stdout)).toEqual(["apps/demo/dist", "coverage"]);
    } finally {
      fixture.cleanup();
    }
  });

  it("reports actual successful and empty cleanup counts", () => {
    const fixture = createCleanFixture();
    try {
      fixture.write("coverage/output.txt");
      const first = fixture.run();
      expect(first.status).toBe(0);
      expect(first.stdout).toContain("已清理：coverage");
      expect(first.stdout).toContain("清理完成：1 个目录");
      expect(fixture.run().stdout).toContain("清理完成：0 个目录");
    } finally {
      fixture.cleanup();
    }
  });
});
