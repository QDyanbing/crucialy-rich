# 环境要求

本仓库默认使用 Volta 固定工具链。

## 版本

- Node.js：`>=22.14.0 <23`
- pnpm：`>=8.6.11 <9`
- Volta pin：Node.js `22.14.0`，pnpm `8.6.11`

## 安装

```sh
pnpm install
pnpm hooks:install
```

安装前会执行 `scripts/verify-package-manager.mjs`：

- 阻止 npm、yarn 等非 pnpm 安装。
- 校验 Node.js 版本范围。
- 校验 pnpm 版本范围。

安装门禁仅接受完整稳定版本号，拒绝 `-rc`、额外后缀及不完整版本；pnpm 必须是 user agent 的首个包管理器标识，不能把 npm/yarn 字符串中附带的 `pnpm/` 当作实际安装器。工具链边界由隔离子进程测试覆盖，不修改开发机版本。

这是开发流程检查，不是安全隔离；环境变量可被调用者设置，也可主动跳过生命周期脚本。Volta 精确版本、engines 支持范围和 CI 配置仍需一起维护。

## 包管理约束

- `packageManager` 固定为 `pnpm@8.6.11`。
- `.npmrc` 开启 `engine-strict` 和 `package-manager-strict`。
- `.npmrc` 开启 `save-exact`，新增依赖默认写入精确版本。
