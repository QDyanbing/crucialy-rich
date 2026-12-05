# 发布包验收

当前仍为 `0.1.0` 发布候选。以下命令只创建、检查并清理本地归档，不创建 tag、GitHub Release 或发布 npm 包。

```sh
pnpm build
pnpm test:packages
pnpm test:tarballs
```

`pnpm check` 按上述顺序执行已有构建产物冒烟和真实 tarball 验收。单独运行 `test:tarballs` 不会自动重建，因此正式验收应先构建，不能用旧 `dist` 的成功替代最新源码构建。

## 归档检查

- 从仓库根目录执行固定版本 pnpm 的 `--dir packages/... pack`，忽略生命周期脚本，在系统临时目录生成 `.tgz`。不会安装依赖或访问 registry；依赖需事先按锁文件安装。
- core/react 各保留六个逻辑文件：`package.json`、`README.md`、`LICENSE`、`dist/index.js`、`dist/index.js.map`、`dist/index.d.ts`。不允许源码目录、环境文件、node_modules 或链接类型条目进入包。
- pnpm 8.6.11 可能同时输出 `package/./dist/index.js` 与 `package/dist/index.js`。仅当大小、UTF-8 内容一致且原始路径不重复时按同一逻辑文件处理；不同内容或重复原始路径拒绝。单文件最多 8 MiB，总条目正文最多 32 MiB，别名也计入预算。
- 检查公开元信息、ESM/类型入口真实存在、exports 范围、core 的兼容依赖转换和 React peers。React 包的 `workspace:^` 必须转换为 core 的 `^版本号`。
- source map 必须有本地 bundle 引用、v3 基本结构、非空 mappings 和完整内嵌源码；不要求发布源文件，也未验证每段 VLQ 映射位置。
- MIT 正文与仓库许可证一致，README 与源文件一致。对包根单独执行文档检查，不能依赖归档外的 `../../docs`；在线文档链接使用仓库 URL，当前指向 `master`，发布时应决定是否固定到对应 tag。

## 消费验证

将两个归档的已验证文件还原到临时项目的 `node_modules/@crucialy-rich/...`，这两个目录不是工作区源码符号链接。复用已安装的 marked、parse5、React/ReactDOM 及 React 类型依赖，通过独立 Node 进程验证 ESM 导入、SSR 中文内容和私有 source 子路径拒绝；再用 TypeScript NodeNext、严格类型和 `skipLibCheck: false` 验证真实发布声明。类型夹具不继承仓库 paths alias，并保留错误赋值断言，避免声明悄悄退化为 any。

这不是离线 `pnpm install` 或 registry 全新安装证明：外部依赖通过符号链接复用锁文件中的版本，没有测试任意 React 18/19 组合或所有构建工具。原有 `test:packages` 功能冒烟继续保留。

## 清理与限制

正常成功或抛错后通过 `finally` 清理临时目录，仓库根不保留 tarball；进程被强杀或系统崩溃时不保证清理。tar 解析采用精确版本的根开发依赖，仅用于本仓库生成的归档，不作为任意不可信归档的安全扫描器。修改发布文件策略、入口或依赖时同步更新测试、验收说明和消费夹具。
