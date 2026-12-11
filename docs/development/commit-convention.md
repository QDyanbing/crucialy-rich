# 提交规范

提交信息使用 Conventional Commits。

格式：

```text
<type>[(scope)][!]: <subject>
```

允许的 `type`：

- `build`
- `chore`
- `ci`
- `docs`
- `feat`
- `fix`
- `perf`
- `refactor`
- `revert`
- `style`
- `test`

规则：

- 标题最长 100 个字符。
- 标题必须包含允许的 `type`。
- `subject` 使用英文或中文均可；创建 PR 时标题按仓库协作规则使用英文。
- 提交前建议运行 `pnpm check`。

示例：

```text
chore: 配置工作区脚本
test: 增加演示冒烟测试
docs: 记录工程结构
```

执行 `pnpm hooks:install` 后，`.githooks/commit-msg` 会使用 commitlint 校验提交信息。

## CI 提交范围

CI 在安装依赖后、工程检查前执行 `pnpm check:commits --fetch-missing`，与本地 hook 共用仓库的 `commitlint.config.cjs`，校验完整提交信息而不是 PR 标题。保留 commitlint 默认的合并等忽略规则；不因基线提交的旧格式阻断正常增量。

- 普通 push：检查 `after` 可达且 `before` 不可达的所有提交；强推允许两条历史分叉，不要求 `before` 是祖先。
- PR：检查真实 `pull_request.base.sha` 到 `head.sha` 的集合差，不校验 GitHub 合成 merge commit，也不只看最后一个提交。
- 首次推送：仅明确全零 `before` 才表示无基线，检查 `after` 的全部可达历史，包括根提交。新分支从旧历史分出时也适用，不自动猜测默认分支基线。
- 删除分支：仅明确 `deleted: true`、合法 `before` 和全零 `after` 才跳过。
- 缺字段、未知事件、非法 SHA、对象缺失或历史不完整均报错，不作为零提交通过。

CI 使用 `fetch-depth: 0`。本地默认离线，不自动 fetch；显式 `--fetch-missing` 才允许从 `origin` 获取完整浅克隆历史或缺失的边界对象。恢复会写 Git 对象和 `FETCH_HEAD`，不切换分支、不改工作区；无权限、不可达旧对象或获取失败仍阻断。

## 本地复验

`pnpm check` 不猜测提交范围，也不要求 GitHub 事件环境。提交范围单独检查：把示例变量替换为完整的 40 位或 64 位 SHA，不接受短 SHA、分支名或任意 rev 表达式。

```sh
pnpm check:commits --from "$BASE_SHA" --to "$HEAD_SHA"
pnpm check:commits --event /path/to/event.json --event-name push
pnpm check:commits --help
```

显式全零 `--from` 同样检查全部可达历史；相同有效边界得到的空范围通过。多个不合规提交会汇总 SHA、标题和规则错误。

- 退出码 `0`：全部合规、已验证的空范围或合法删除事件。
- 退出码 `1`：存在不合规提交。
- 退出码 `2`：参数、事件、Git 历史或配置无法校验。

这是基于仓库配置的协作质量门禁，不是阻止恶意修改 workflow、配置或脚本的安全沙箱；是否设为合并必需检查由远端分支保护决定。
