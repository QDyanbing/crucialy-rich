# 初始化流程

这份流程用于新机器、新成员或新 CI 环境第一次跑通项目。

## 1. 准备工具链

推荐先安装 Volta，让仓库自动选择固定版本：

- Node.js：`22.14.0`
- pnpm：`8.6.11`

如果不用 Volta，也必须满足：

- Node.js：`>=22.14.0 <23`
- pnpm：`>=8.6.11 <9`

## 2. 安装依赖

```sh
pnpm install
```

安装前会自动执行 `scripts/verify-package-manager.mjs`，校验包管理器和版本范围。

## 3. 启用 Git 钩子

```sh
pnpm hooks:install
```

启用后：

- `pre-commit` 会检查 staged 文件格式和 lint。
- `commit-msg` 会校验 Conventional Commits。

## 4. 安装浏览器依赖

第一次本地运行 e2e 前执行：

```sh
pnpm test:e2e:install
```

CI 会自动安装 Playwright Chromium，本地需要手动执行一次。

CI runner 固定为 `ubuntu-24.04`，与仓库锁定的 Playwright `1.52.0` 兼容。不要直接改为 `ubuntu-latest`：系统版本自动升级可能导致浏览器依赖安装失败。升级 runner 时需同时确认 Playwright 支持范围，并更新浏览器缓存键中的 Ubuntu 版本；缓存按操作系统、架构、Ubuntu 版本和锁文件隔离，命中后仍安装系统依赖。

Linux 新机器如果缺少浏览器系统依赖，可以执行：

```sh
pnpm test:e2e:install:deps
```

## 5. 验证工程链路

基础验证：

```sh
pnpm check
```

完整验证：

```sh
pnpm check:all
```

`pnpm check:all` 会运行 `pnpm check` 和 `pnpm test:e2e`。

## 6. 启动演示

```sh
pnpm dev
```

默认地址：

```text
http://127.0.0.1:5173/
```

当前演示提供文档模型 JSON、React 组件渲染示例、选区调试入口、浏览器选区同步验证和基础编辑闭环验收。

## 7. 清理生成产物

```sh
pnpm clean --dry-run
pnpm clean
```

先预览再清理演示/包构建产物、覆盖率、Playwright 报告和测试结果。需要保留的报告先另行归档；符号链接或意外非目录会阻断，不接受任意清理路径。请先停止构建、测试和开发服务，详见[生成产物清理](./cleanup.md)。

## 常见问题

| 问题                             | 处理方式                                                             |
| -------------------------------- | -------------------------------------------------------------------- |
| `pnpm install` 被阻止            | 确认使用 pnpm，且版本满足 `>=8.6.11 <9`                              |
| Node.js 版本不匹配               | 使用 Volta 或 nvm 切到 Node.js `22.14.0`                             |
| `pnpm test:e2e` 提示浏览器不存在 | 先执行 `pnpm test:e2e:install`                                       |
| Linux 浏览器系统依赖缺失         | 执行 `pnpm test:e2e:install:deps`                                    |
| 提交信息被拒绝                   | 按 `docs/development/commit-convention.md` 使用 Conventional Commits |
| 代码检查扫到构建产物             | 执行 `pnpm clean` 后重试                                             |
