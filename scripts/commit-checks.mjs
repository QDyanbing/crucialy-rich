import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import load from "@commitlint/load";
import lint from "@commitlint/lint";
import { execFileSync } from "node:child_process";

export function repositoryGitEnvironment(environment) {
  const isolated = { ...environment };
  for (const key of [
    "GIT_DIR",
    "GIT_COMMON_DIR",
    "GIT_WORK_TREE",
    "GIT_IMPLICIT_WORK_TREE",
    "GIT_PREFIX",
    "GIT_NAMESPACE",
    "GIT_OBJECT_DIRECTORY",
    "GIT_ALTERNATE_OBJECT_DIRECTORIES",
    "GIT_INDEX_FILE",
    "GIT_SHALLOW_FILE",
    "GIT_GRAFT_FILE",
    "GIT_REPLACE_REF_BASE",
  ])
    delete isolated[key];
  return isolated;
}

function git(repository, args) {
  return execFileSync(
    "git",
    ["--no-pager", "--no-replace-objects", "-C", repository, ...args],
    {
      encoding: "utf8",
      env: repositoryGitEnvironment(process.env),
      timeout: 30_000,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
}

export function resolveCommit(repository, value, fetchMissing = false) {
  const sha = parseCommitSha(value);
  let resolved;
  try {
    resolved = git(repository, [
      "rev-parse",
      "--verify",
      "--end-of-options",
      `${sha}^{commit}`,
    ]).trim();
  } catch {
    if (!fetchMissing)
      throw new Error(
        `Git 提交对象不可用：${sha}；请补全 checkout 历史或获取边界对象。`,
      );
    try {
      git(repository, ["fetch", "--no-tags", "origin", sha]);
      resolved = git(repository, [
        "rev-parse",
        "--verify",
        "--end-of-options",
        `${sha}^{commit}`,
      ]).trim();
    } catch {
      throw new Error(`无法从 origin 获取提交边界：${sha}`);
    }
  }
  assert.equal(resolved, sha, "边界必须直接指向 commit，不接受 tag/blob 对象");
  return resolved;
}

export function listCommitIds(repository, plan, fetchMissing = false) {
  if (plan.kind === "skip") return [];
  assert.equal(plan.kind, "range", "必须提供明确的提交范围");
  parseCommitSha(plan.to);
  if (plan.from !== null) parseCommitSha(plan.from);
  if (git(repository, ["rev-parse", "--is-shallow-repository"]).trim() === "true") {
    assert.ok(
      fetchMissing,
      "浅克隆不能证明提交范围完整；请获取完整历史或显式使用 --fetch-missing",
    );
    try {
      git(repository, ["fetch", "--unshallow", "--no-tags", "origin"]);
    } catch {
      throw new Error("无法从 origin 补全浅克隆历史");
    }
    assert.equal(
      git(repository, ["rev-parse", "--is-shallow-repository"]).trim(),
      "false",
      "获取后历史仍不完整",
    );
  }
  const to = resolveCommit(repository, plan.to, fetchMissing);
  const from =
    plan.from === null ? null : resolveCommit(repository, plan.from, fetchMissing);
  return git(repository, [
    "rev-list",
    "--reverse",
    "--topo-order",
    to,
    ...(from ? ["--not", from] : []),
  ])
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((sha) => parseCommitSha(sha));
}

export function readCommitMessages(repository, ids) {
  return ids.map((value) => {
    const sha = resolveCommit(repository, value);
    const message = git(repository, [
      "-c",
      "i18n.logOutputEncoding=UTF-8",
      "show",
      "--no-patch",
      "--no-show-signature",
      "--no-notes",
      "--format=%B",
      sha,
    ]);
    return { sha, message };
  });
}

const root = fileURLToPath(new URL("../", import.meta.url));

export function parseCommitSha(value, allowZero = false) {
  assert.ok(
    typeof value === "string" && /^(?:[a-f\d]{40}|[a-f\d]{64})$/i.test(value),
    "必须提供完整 Git 提交 SHA",
  );
  if (/^0+$/.test(value)) {
    assert.ok(allowZero, "提交 SHA 不能是零值");
    return null;
  }
  return value.toLowerCase();
}

export function planCommitEvent(eventName, event) {
  assert.ok(
    event && typeof event === "object" && !Array.isArray(event),
    "事件 payload 必须是对象",
  );
  if (eventName === "pull_request") {
    return {
      kind: "range",
      from: parseCommitSha(event.pull_request?.base?.sha),
      to: parseCommitSha(event.pull_request?.head?.sha),
      source: "pull_request",
    };
  }
  if (eventName === "push") {
    if (event.deleted === true) {
      parseCommitSha(event.before);
      assert.equal(
        parseCommitSha(event.after, true),
        null,
        "删除事件必须使用零值 after",
      );
      return { kind: "skip", source: "push", reason: "分支删除事件没有待校验新提交" };
    }
    return {
      kind: "range",
      from: parseCommitSha(event.before, true),
      to: parseCommitSha(event.after),
      source: "push",
    };
  }
  throw new Error(`不支持提交范围事件：${eventName}`);
}

export async function lintCommitMessages(records) {
  const config = await load(
    {},
    {
      cwd: root,
      file: fileURLToPath(new URL("../commitlint.config.cjs", import.meta.url)),
    },
  );
  assert.ok(Object.keys(config.rules).length > 0, "提交信息规则不能为空");
  const options = {
    parserOpts: config.parserPreset?.parserOpts,
    plugins: config.plugins,
    ignores: config.ignores,
    defaultIgnores: config.defaultIgnores !== false,
  };
  return Promise.all(
    records.map(async ({ sha, message }) => {
      const result = await lint(message, config.rules, options);
      return {
        sha,
        subject: message.split(/\r?\n/, 1)[0],
        valid: result.valid,
        errors: result.errors,
        warnings: result.warnings,
      };
    }),
  );
}
