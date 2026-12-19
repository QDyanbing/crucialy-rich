# 参与贡献

感谢参与 `crucialy-rich`。当前已完成第 1–24 周计划内能力闭环，处于 `0.1.0` 发布候选阶段；贡献内容应继续保持代码、测试、Demo、文档和 QA 记录同步更新。

## 开发流程

1. 使用符合仓库规则的分支名，例如 `aaa-bbb-ccc`。
2. 安装依赖并启用 hooks。

   ```sh
   pnpm install
   pnpm hooks:install
   pnpm test:e2e:install
   ```

   Linux 新机器如果缺少浏览器系统依赖，可以改用：

   ```sh
   pnpm test:e2e:install:deps
   ```

3. 修改前先确认任务范围和已有能力：工程维护任务不扩展编辑器逻辑；功能修改须核对现有契约、已知边界与对应回归测试。
4. 提交前运行质量门禁。

   ```sh
   pnpm check
   ```

5. 涉及 demo 或浏览器行为时额外运行：

   ```sh
   pnpm test:e2e
   ```

完整初始化流程见 [初始化流程](./docs/development/initialization-flow.md)。

## 提交信息

提交信息遵循 Conventional Commits：

```text
<type>: <subject>
```

允许的 `type` 以 `commitlint.config.cjs` 为准。常用示例：

- `docs: update README tooling guide`
- `test: add Playwright smoke`
- `chore: configure workspace scripts`

本地 hook 和 CI 共用仓库规则。CI 校验 push / PR 的提交范围，不以 PR 标题替代提交信息；本地可用 `pnpm check:commits --from "$BASE_SHA" --to "$HEAD_SHA"` 单独复验，边界需完整 SHA。首次推送、缺失历史和退出码见[提交规范](./docs/development/commit-convention.md#ci-提交范围)。

## PR 要求

- 候选版本调整需同步发布草稿、两个包 README 和安全策略的候选行，运行 `pnpm check:release`；检查只读，不代表已获发布授权，见[候选资料检查](./docs/development/release-candidate.md)。
- 有意义的工程或用户可见变更需同步更新 `CHANGELOG.md` 的“未发布”分类，避免重复分组；`pnpm check:changelog` 已纳入总检查，规则与边界见[变更记录维护](./docs/development/changelog.md)。
- PR 标题使用英文。
- PR 内容使用中文。
- PR 描述需要说明变更范围、验证结果和风险。
- 对应的文档、测试或 QA 记录应随变更一起更新。

## Issue 要求

- 缺陷优先使用缺陷报告模板，并提供复现步骤。
- 需求优先写清楚背景问题、建议方案和验收标准。
- 工程任务应包含完成清单。
