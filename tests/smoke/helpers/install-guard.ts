import { spawnSync } from "node:child_process";

const guardUrl = new URL(
  "../../../scripts/verify-package-manager.mjs",
  import.meta.url,
);

export function runInstallGuard(nodeVersion: string, userAgent = "pnpm/8.6.11") {
  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `Object.defineProperty(process.versions, "node", { value: process.env.TEST_NODE_VERSION }); await import(${JSON.stringify(guardUrl.href)});`,
    ],
    {
      encoding: "utf8",
      timeout: 5_000,
      env: {
        ...process.env,
        TEST_NODE_VERSION: nodeVersion,
        npm_config_user_agent: userAgent,
      },
    },
  );
}
