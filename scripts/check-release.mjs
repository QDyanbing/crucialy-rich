import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createReleaseCandidate,
  validateReleaseNote,
  validatePackageReadme,
  validateSecurityCandidate,
} from "./release-candidate.mjs";

const usage = "用法：node scripts/check-release.mjs [--root <目录> | --help]";
function inconsistent(error) {
  console.error(`候选资料不一致：${error.message}`);
  process.exitCode = 1;
}
function main() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--help") {
    console.log(usage);
    return;
  }
  if (
    args.length &&
    (args.length !== 2 || args[0] !== "--root" || !args[1] || args[1].startsWith("--"))
  )
    throw new Error(usage);
  const root = resolve(args[1] ?? fileURLToPath(new URL("../", import.meta.url)));
  const read = (path) => readFileSync(resolve(root, path), "utf8");
  const manifest = JSON.parse(read("package.json"));
  const packages = ["core", "react"].map((name) =>
    JSON.parse(read(`packages/${name}/package.json`)),
  );
  let candidate;
  try {
    candidate = createReleaseCandidate(manifest, packages);
  } catch (error) {
    inconsistent(error);
    return;
  }
  const note = read(`docs/release-notes/${candidate.version}.md`);
  const readmes = ["core", "react"].map((name) => ({
    name,
    source: read(`packages/${name}/README.md`),
  }));
  const security = read("SECURITY.md");
  try {
    validateReleaseNote(candidate, note);
    for (const { name, source } of readmes)
      validatePackageReadme(candidate, name, source);
    validateSecurityCandidate(candidate, security);
  } catch (error) {
    inconsistent(error);
    return;
  }
  console.log(`候选资料检查通过：${candidate.version}，3 份包清单，4 份文档。`);
  console.log(
    `React 同伴范围：react ${candidate.peers.react}；react-dom ${candidate.peers["react-dom"]}（均为必需）。`,
  );
}
try {
  main();
} catch (error) {
  console.error(`候选资料检查失败：${error.message}`);
  process.exitCode = 2;
}
