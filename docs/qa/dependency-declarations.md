# QA：依赖声明结构与范围

## 范围与复现

2026-12-24 补强[依赖声明边界](../development/package-artifacts.md#依赖声明边界)，不改组件、公开 API、依赖版本或发布行为。

基线 `def17a1` 中，`createConsumerDependencies` 接受三个空格作为范围，随后 `validateInstalledDependency` 也接受任意满足通配默认值的安装版本。已在原脚本中用 `react@18.3.1` 复现；当前范围检查先拒绝空字符串或纯空白，不再借 semver 的空范围默认值通过。

依赖 section 原先用空值回退或对象展开处理，无法可靠区分字段缺省与显式非法值。现在源清单与归档清单分别验证，不能只因两边同样非法就通过相等比较。

## 自动化覆盖

新增 3 个测试文件、41 项测试：

- 声明提取和独立安装版本校验均拒绝空、ASCII/Unicode 纯空白、null 和非字符串范围。
- 不支持的标签、alias、workspace 或本地路径规格在供应外部依赖前失败；这是当前离线消费场景的策略，不宣称这些规格在 npm 中都非法。
- 显式 `*` 与有效范围两端的空白保留，未强制所有依赖改为精确版本。
- 三种依赖 section 的 null、数组、字符串，以及非对象清单被拒绝；缺省或空对象仍允许。
- 元数据缺省也不能掩盖非法 peer section；打包时源、归档任一侧或两侧同时错误均失败。
- 相等但空白/非 registry 的打包范围不能通过；内部公开包排除规则及已有 workspace 转换继续保留。

```sh
pnpm exec vitest run tests/smoke/package-dependency-ranges.test.ts tests/smoke/package-dependency-sections.test.ts tests/smoke/package-packed-dependency-shapes.test.ts
```

检查复用同一个 registry 范围断言和 section 读取规则，不执行安装、不自动修复或更新清单。真实打包仍由已有临时目录流程负责，旧浏览器报告与结果先备份，避免新回归覆盖旧证据。

## 验证边界

`pnpm install --frozen-lockfile` 通过。`CI=true pnpm check` 通过 432 个文件、3490 项测试，含格式/lint/类型、候选资料、构建和真实 tarball 的 ESM/SSR、缺依赖反例与严格 NodeNext/Bundler 类型消费。`CI=true pnpm test:e2e --retries=0` 通过 455 项 Chromium 用例；文档收尾后再次检查格式、链接、变更记录、候选资料及本轮提交规范。原有 Demo 大于 500 KB 的非阻断提示未变。

全量结果见[全量回归](./full-regression.md)。本轮只校验清单与锁定安装的当前消费场景，不验证所有 npm 协议、所有平台或整个依赖图，也不证明远端发布状态。

本页记录本地验收；提交和推送状态以 Git 为准，新代码的远端 CI 结果需另行确认。未创建 PR/tag、执行 npm 发布或创建 GitHub Release。

## 后续远端验证

2026-12-30 核对已推送基线 `82d8db0` 的 [CI 运行 51575465998](https://github.com/QDyanbing/crucialy-rich/actions/runs/51575465998)，结果成功。该记录覆盖上轮依赖声明修复，不包含本轮调试映射补强。

## 2027-01-02 直接依赖归属

在基线 `f659b4d` 上用内存副本复现：把 React 绑定的 Core 依赖删掉，或同时把源清单和打包清单中的范围改成 `^99.0.0`，原候选构造和打包依赖对比都能通过。工作区另有源码断言，但消费项目预先放入了两个包，不能仅凭能导入就推断清单正确。

新增 6 个测试文件、54 项测试，分别覆盖内部依赖的方向、位置及版本转换，候选 CLI 的只读失败诊断，JS 与类型声明的模块提取，以及[直接导入归属](../development/package-artifacts.md#直接导入归属)。定向复验：

```sh
pnpm exec vitest run tests/smoke/package-internal-*.test.ts tests/smoke/release-internal-dependencies.test.ts tests/smoke/package-*-imports.test.ts tests/smoke/package-import-owners.test.ts
pnpm build
pnpm test:tarballs
```

| 归档入口               | JS 直接依赖                    | 声明直接依赖                   |
| ---------------------- | ------------------------------ | ------------------------------ |
| `@crucialy-rich/core`  | `marked`、`parse5`             | 无                             |
| `@crucialy-rich/react` | `@crucialy-rich/core`、`react` | `@crucialy-rich/core`、`react` |

在实际构建产物的内存副本中，分别让 Core 再导出 `react`、React 绑定再导出 `marked`，JS 和声明的四个反例都报告了本包漏声明的依赖。原文件未改动。这里统计的是入口引用，`react/jsx-runtime` 计入 `react`；未被直接引用的 `react-dom` 仍按必需同伴和 SSR 场景验证。

真实归档另做四次缺包对照，分别移走 Core 使用的 `parse5`、`marked` 和 React 绑定使用的 `@crucialy-rich/core`、`react`。每次都由预期入口报告指定包缺失，恢复后 ESM、SSR、NodeNext 和 Bundler 严格声明消费通过。这里只检查当前两个单文件包的直接引用与锁定依赖，不代表任意传递依赖或 registry 全新安装认证。
