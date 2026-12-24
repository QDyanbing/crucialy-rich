# QA：React 同伴契约

## 范围与基线

2026-12-23 补齐同伴声明、安装文档和消费配对检查。规则见[React 同伴契约](../development/package-artifacts.md#react-同伴契约)及[候选资料检查](../development/release-candidate.md)。不改组件逻辑、公开 API、包版本、运行时或工具链依赖版本。

基线 `f68ba94` 的安装示例使用无限定的 `react react-dom`，没有在实际参数中表达 `>=18 <20` 的支持边界。新检查拒绝该原始 README，当前带引号的显式范围示例通过。候选上下文从公开包清单取值，不硬编码 18/19 范围。

原打包对比只检查三个依赖 section，未对比 `peerDependenciesMeta`；当前针对元数据新增、丢失、改写、非法结构和两端共同 optional 化的反例均拒绝。

## 自动化覆盖

新增 7 个测试文件、52 项测试：

- 真实声明的两个必需 peer、缺失/空/非法范围、semver 规范化一致性与空白差异。
- 同伴元数据只引用已声明 peer、仅允许 boolean optional，React/React DOM 不能变为 optional；显式 false 正常保留。
- 打包前后元数据保真，拒绝相等但同样非法的对象；既有依赖转换和运行时依赖保留规则继续执行。
- 候选随源 peer 范围变化、无限定或部分限定的安装示例失败，未改包版本的 peer-only 文档偏差也失败；CLI 输出真实范围与必需性，不改写无效输入。
- 已安装版本需分别满足公开声明，React 还要满足实际 React DOM 的 React peer。两者各自符合 `>=18 <20` 但 React DOM 要求不同 React 主版本的反例被拒绝。
- 缺少 peer、实际包名不符、范围外版本或 React DOM 缺失/非法 React 要求均拒绝；测试同时读取当前锁定安装的真实清单。

定向检查与真实消费：

```sh
pnpm exec vitest run tests/smoke/package-react-peers.test.ts tests/smoke/package-peer-metadata.test.ts tests/smoke/package-packed-peers.test.ts tests/smoke/package-peer-consumer.test.ts tests/smoke/release-candidate-peers.test.ts tests/smoke/release-peer-*.test.ts
pnpm check:release
pnpm test:tarballs
```

真实 tarball 消费报告 `react@18.3.1, react-dom@18.3.1`，其后继续通过 ESM/SSR、缺依赖反例以及严格 NodeNext/Bundler 声明消费。单测中的 19 元数据夹具不是 19 运行时认证；没有下载或测试全 peer 版本矩阵。

## 验证边界

`pnpm install --frozen-lockfile` 通过。`CI=true pnpm check` 通过 429 个文件、3449 项测试，含格式/lint/类型、构建、候选声明和真实包消费。`CI=true pnpm test:e2e --retries=0` 通过 455 项 Chromium 用例。文档收尾后再次检查格式、链接、变更记录、候选资料和本轮提交规范；原有 Demo 大于 500 KB 的非阻断构建提示未变。

不自动安装、升级或求解配对，不替代 npm/pnpm 的完整依赖图解析；只补齐当前 React/React DOM 这层声明与实际供应关系。正文版本描述、任意等价 shell 命令、所有传递 peer 和远端发布状态不由本轮证明。

全量结果见[全量回归](./full-regression.md)。本页记录本地验收，提交/推送状态以 Git 为准，新提交远端 CI 结果需另行确认；未创建 PR/tag、执行 npm 发布或创建 GitHub Release。原有浏览器报告和结果先备份到系统临时目录，避免新回归覆盖旧证据。

## 后续远端验证

2026-12-24 核对已推送基线 `def17a1` 的 [CI 运行 51303614817](https://github.com/QDyanbing/crucialy-rich/actions/runs/51303614817)，结果成功。该记录覆盖上轮同伴契约检查，不包含本轮依赖声明边界修复。
