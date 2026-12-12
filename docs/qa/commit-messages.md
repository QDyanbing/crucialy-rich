# QA：提交信息范围门禁

## 范围与规则

2026-12-11 补齐远端提交信息检查；本地 hook 不变，CI 与 CLI 共用仓库 commitlint 规则。实现、使用方式和退出码见[提交规范](../development/commit-convention.md)。本轮不修改编辑器内核、React 组件、Demo 或发布 API。

新增 `@commitlint/load`、`@commitlint/lint` 为固定 `19.8.1` 开发依赖，与原有 CLI 版本一致；发布包没有新增运行时依赖。

## 真实仓库验证

新增 12 个测试文件、60 项测试，另有 1 项现有工作流契约测试扩展。测试用独立临时 Git 仓库和真实 Node 子进程，不更改项目分支、用户 Git 配置或远端仓库。

- 规则复用：中英文标题、scope、breaking、完整正文、100 字符边界、非法 type 和默认合并忽略。
- 范围选择：增量排除旧基线、有效空范围、PR 真实 head、首次推送包含根提交、合法删除跳过、多个错误汇总。
- 失败关闭：非法或短 SHA、缺失事件字段、无效 JSON、未知事件、缺失提交、tag/blob 对象和重复/混用参数。
- 历史恢复：默认离线拒绝浅克隆；显式获取后校验完整范围；本地 file 远端验证缺失分叉边界恢复与失败诊断。
- 消息隔离：完整正文不混入 notes/signature，replace refs 不改变读取的原始提交内容。
- 仓库隔离：检查前后 HEAD、refs、暂存 diff、未跟踪内容不变；不切换分支或改写消息。
- CI 契约：完整检出，安装后、工程检查前执行提交门禁；维持只读仓库权限和失败阻断，不使用 `pull_request_target`。

定向回归可运行：

```sh
pnpm exec vitest run tests/smoke/commit-*.test.ts tests/smoke/ci-workflow.test.ts
```

恢复测试只访问临时本地 file 远端；未证明 GitHub 对任意已删除、强推后不可达对象都允许获取。获取失败会报错，不降级通过。

## 验证边界

本地执行 `pnpm install --frozen-lockfile` 成功；`CI=true pnpm check` 通过 402 个文件、3242 项测试，以及构建、公开包和真实 tarball 消费验证。`CI=true pnpm test:e2e --retries=0` 通过全部 455 项 Chromium 用例。文档收尾后再次检查格式、链接和最终批次提交信息；原有 Demo 大于 500 KB 的非阻断提示仍保留。

完整本地检查和 Chromium 回归结果记录在[全量回归](./full-regression.md)。本轮尚未 push，新增 CI 步骤尚无远端运行结果；本地 workflow 契约测试不代替 GitHub runner 实测。未创建 PR、tag 或 npm 发布，未调整远端分支保护。

## 后续远端验证

2026-12-12 核对上轮已推送提交 `6ea4950` 的 [CI 运行 48728737678](https://github.com/QDyanbing/crucialy-rich/actions/runs/48728737678)，状态为成功。该结果覆盖已接入的提交信息门禁，不包含本轮尚未推送的清理脚本修改。
