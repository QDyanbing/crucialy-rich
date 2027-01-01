# QA：提交检查的 Git 上下文

## 基线与范围

2027-01-01，基线 `255e81b`。先在两个临时仓库复现：继承另一个仓库的 `GIT_DIR` 时，即使指定 `--repository` 和目标仓库的完整 SHA，检查仍错误报告对象不可用。现在只过滤明确的仓库位置、存储和历史覆盖变量，Git 的每次读取及显式恢复共用同一环境构造。

本轮不改编辑器源码、公开 API、commitlint 规则等级、依赖版本或包版本；仍为未发布的 `0.1.0` 候选。行为与限制见[提交规范](../development/commit-convention.md#git-子进程上下文)。

## 自动化覆盖

新增 5 个测试文件、26 项测试，均使用临时仓库或显式虚构环境，不读取或输出真实凭据：

- `commit-repository-environment`：外部 Git 目录/公共目录、组合环境、对象库/alternates/索引路径；真实浅克隆不能被空的外部 shallow 文件伪装成完整历史。
- `commit-environment-contract`：逐项过滤 12 个仓库变量；保留 PATH、HOME、SSH、凭据入口、运行时 Git 配置和调用方的禁用 lazy-fetch 设置。
- `commit-fetch-environment`：缺少显式选项时不创建 FETCH_HEAD；本地文件远端恢复只写目标仓库，另一个仓库的 refs、index、工作区状态和 FETCH_HEAD 保持不变。
- `commit-worktree-environment`：路径含空格、`.git` 为文件的 linked worktree，以及裸仓库，在外部 Git 环境下仍检查正确范围。
- `commit-warning-cli`：正文缺前置空行只警告；错误与警告同时出现、按规则条数汇总、干净范围及空范围的零警告结果。

```sh
pnpm exec vitest run tests/smoke/commit-*.test.ts
pnpm install --frozen-lockfile
CI=true pnpm check
CI=true pnpm test:e2e --retries=0
```

## 验收记录

`pnpm install --frozen-lockfile` 与 `CI=true pnpm check` 通过：444 个 Vitest 文件、3588 项测试，包含格式、lint、类型、构建、真实 tarball 的 ESM/SSR 和 NodeNext/Bundler 类型消费。`CI=true pnpm test:e2e --retries=0` 通过 455 项 Chromium 测试。收尾文档复验为 117 个 Markdown 文件、469 个本地链接，变更记录 310 条，候选资料检查通过；本轮提交范围另外校验，不把 warning 计入失败。

固定使用 Node 22.14.0、pnpm 8.6.11；本机 Git 2.55.0。旧 Playwright 报告和结果已备份到本机临时目录，不执行仓库清理命令。完整检查和浏览器日志分别保留于本机 `/tmp/crucialy-rich-git-context-check-2027-01-01.log`、`/tmp/crucialy-rich-git-context-e2e-2027-01-01.log`；Demo 超过 500 KB 的非阻断提示未变。最新摘要见[全量回归](./full-regression.md)。

## 边界

不是 Git 配置或不可信仓库的安全沙箱；不清空认证/配置、不修改父进程环境。未认证所有旧 Git、remote helper、认证提供方或 partial clone 的自动补对象行为；严格离线需完整对象库或受支持的 Git 禁用 lazy fetch。恢复测试只使用本地文件远端，不联网获取测试仓库。

此前基线 [CI 52704657960](https://github.com/QDyanbing/crucialy-rich/actions/runs/52704657960) 成功，不代表本轮新提交的远端结果。提交和推送以实际 Git 状态为准，未创建 PR/tag 或发布包。
