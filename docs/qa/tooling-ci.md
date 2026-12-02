# QA：安装门禁与 CI 诊断

## 执行信息

- 日期：2026-11-29；分支：`master`。
- 范围：安装脚本、工程冒烟、Playwright 配置、CI 报告；不改 Core/React/Demo 实现或公开 API。
- `pnpm install --frozen-lockfile` 通过，锁文件无需重新解析；实际 preinstall 成功。
- `pnpm exec vitest run tests/smoke`：8 个文件、60 项通过，比上一基线净增 50 项。

## 门禁证据

| 范围       | 验收                                                                      |
| ---------- | ------------------------------------------------------------------------- |
| 工作区     | 读取实际包配置、workspace YAML、构建/类型脚本与 workspace 依赖，6 项通过  |
| Node       | 稳定版本上下界、预发布、不完整/额外后缀和前导零，12 项子进程测试通过      |
| pnpm       | 完整版本、安装器首 token、尾随平台信息及错误诊断，16 项子进程测试通过     |
| 工具链     | Volta/packageManager、包级 engines、严格安装默认值及 preinstall，5 项通过 |
| 浏览器配置 | CI/本地并发、重试、服务复用、时限与截图/Trace 配置，4 项通过              |
| CI YAML    | runner、两级缓存键、冻结锁文件、步骤顺序、权限、时限和产物策略，8 项通过  |

另有 9 项既有 Demo 命令策略与链接范围冒烟继续通过。

## 失败演练

使用未提交的临时用例打开 Demo 后主动制造断言失败，以 `CI=true`、一次重试运行；预期退出码 1，首次和重试均生成失败截图，重试生成 `trace.zip`，HTML 报告包含附件。截图已查看，`unzip -t` 验证 Trace 无损。临时用例随后删除，不纳入正式套件，生成文件继续受 `.gitignore` 忽略。

首轮全量 `CI=true pnpm check:all` 退出码为 0，但浏览器结果为 454 项直接通过、1 项重试通过：旧 Slash 测试在初始定位稳定前修改 `scrollTop`，与活动项可见性 Effect 竞态。补上既有 `alignWithCaret` 等待，未放宽精确滚动断言。随后执行 `CI=true pnpm exec playwright test tests/e2e/overlay-viewport.spec.ts --grep 'scrolls only' --repeat-each=20 --retries=0`，桌面/手机各 20 次，共 40 次通过；再关闭重试重跑完整浏览器套件，最终结果见[全量回归](./full-regression.md)。

## 限制

本次在 macOS 上以 `CI=true` 验证执行策略，不是 Ubuntu 系统依赖安装证明。上一笔 runner 修复 `34a4475` 的 [GitHub CI 已成功](https://github.com/QDyanbing/crucialy-rich/actions/runs/46231581698)，本轮新增上传步骤尚未推送，不能据此宣称远端产物已验证。取消、job 超时、上传服务故障、浏览器启动失败时不保证有完整产物；本地正常默认不重试，未必有 Trace。安装门禁不是安全隔离，不新增发布或 tag。诊断方式见[测试策略](./test-strategy.md#ci-执行与诊断)。

## 后续远端验证

2026-12-02 核对：`4aa4ec0` 的 [GitHub CI 已通过](https://github.com/QDyanbing/crucialy-rich/actions/runs/46248210432)，Actions API 返回 `playwright-evidence` 产物存在且未过期，大小为 1548746 字节。此证据补足上文当时尚未推送的上传验证，不代表未来任务取消或上传服务异常时仍保证有报告。
