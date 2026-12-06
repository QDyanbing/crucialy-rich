# QA：真实发布包验收

## 执行信息

- 日期：2026-12-05；分支：`master`。
- 范围：真实 pnpm tarball、公开元信息、包内 README、独立 ESM/SSR/NodeNext 消费；未改编辑器实现或公开 API。
- `pnpm install --frozen-lockfile` 通过；tar `8.1.3` 为精确版本的根开发依赖，满足当前 Node.js 版本，不进入编辑器包。
- `CI=true pnpm check` 通过：386 个文件、3119 项单测，格式、文档、Lint、根/包类型、构建、旧构建产物冒烟及新增 tarball 验收均通过。
- `CI=true pnpm test:e2e --retries=0`：2 个 worker、455 项全部直接通过；最终文档检查为 105 个 Markdown 文件、399 个本地链接。

## 新增回归

| 范围        | 用例数 | 验收内容                                                      |
| ----------- | ------ | ------------------------------------------------------------- |
| 身份        | 9      | 包名/版本、MIT、ESM、private、sideEffects、public access      |
| 入口        | 10     | 归档中存在 ESM/声明入口，条件一致、类型优先，不暴露源码子路径 |
| 清单        | 13     | 六个逻辑文件、路径与条目类型、重复/别名冲突和大小预算         |
| 依赖        | 9      | core 范围转换、外部依赖钉定、React peers、本地协议拒绝        |
| source map  | 8      | 本地 bundle 引用、v3 结构、内嵌源码和非空 mappings            |
| 法律文件    | 5      | 完整 MIT 与中文 README 内容一致                               |
| 真实 tar    | 6      | 正常/别名、非发布文件、符号链接、损坏 tar、同长度内容冲突     |
| README 链接 | 5      | 只分发包内文件时仍可读，拒绝依赖归档外文档和缺失资源          |

8 个新文件共 65 项测试通过；子进程执行真实检查模块，tar 夹具用解析库创建，不用预设结果代替归档解析。

## 消费证据

完整检查真实生成 `@crucialy-rich/core@0.1.0` 和 `@crucialy-rich/react@0.1.0`，各验收六个逻辑文件；pnpm 的点斜线别名只有正文一致时才接受。包内 README 不再引用未分发的 `../../docs`，用仓库在线地址替代；在线地址未做网络可达性验证。

临时项目中的 core/react 从归档文件还原，不链接源码；Node 子进程验证导入、SSR 中文输出、包元信息导出和私有路径拒绝。独立 NodeNext 夹具用 `strict`、`skipLibCheck: false` 编译 JSX/ref/onChange，错误赋值断言生效。完成后检查临时目录前缀，剩余打包目录为 0；正常抛错也走 finally 清理，但不承诺强杀后的清理。

## 限制

本次只使用锁定的外部依赖与当前 React 18 版本，不是 registry 全新安装、所有 React peer 组合或任意构建工具证明。没有验证每段 source map 映射位置，也不把 tar 验收当作不可信压缩包安全沙箱；详见[发布包验收约定](../development/package-artifacts.md)。浏览器零重试结果见[全量回归](./full-regression.md)。未创建 tag、Release、发布 npm 包或推送，本轮新增门禁尚未通过远端 CI 验证。

## 后续远端验证

2026-12-06 核对：上述 `02457af` 版本的 [GitHub CI 已通过](https://github.com/QDyanbing/crucialy-rich/actions/runs/47505517008)。此为前一批真实归档门禁的后续证据，不代表本轮依赖隔离增强已经过远端验证。
