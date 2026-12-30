# QA：发布包调试映射

## 范围与基线

2026-12-30 补强[当前编译器映射验收](../development/source-maps.md)。基线 `82d8db0` 中，把 mappings 改成 `!!!!` 仍通过原始校验，已直接复现。现在分别检查格式、编码、索引和双向坐标，不把非空字符串视为完整映射。

校验拆入独立脚本模块，原工具入口继续重导出；编码/解码使用显式固定的根开发依赖 `@jridgewell/sourcemap-codec@1.5.5`，复用此前已锁定的传递版本，离线安装未下载新包。公开包不增加运行时依赖，组件、API、包版本和构建策略未改。

## 自动化覆盖

新增 7 个测试文件、72 项测试，原有 8 项基本验收继续通过：

- 单层 map、names/source/content 元数据、空 bundle、indexed sections 与 sourceRoot 约束；空内嵌文件和缺省 file 正常保留。
- 独立本地尾注、重定向/非最终/内联尾注拒绝，以及 LF、CRLF 等编译器支持的行边界。
- 规范 VLQ、截断/多余字段、非法字符与非规范顺序，允许未映射段与普通/命名映射混合。
- source/name 索引、非负字段、原始/生成坐标界限、UTF-16 Unicode 列、行末、空尾行及五种行分隔符。
- mappings 非空但没有原始位置时失败；诊断计数区分 mapped/unmapped，不声称语义覆盖率。

```sh
pnpm exec vitest run tests/smoke/source-map-*.test.ts tests/smoke/package-source-map.test.ts
pnpm test:tarballs
```

手动内存转换实验核对了当前 esbuild 对 LF、CRLF、CR、U+2028、U+2029 的原始行索引；真实 core/react 归档分别通过 32889、6885 个 mapped segments。每个真实 map 再以仅未映射的 `A` 副本作负向对照，必须失败，不改写归档或产物。

## 验证边界

`pnpm install --frozen-lockfile` 通过。`CI=true pnpm check` 通过 439 个文件、3562 项测试，含格式/lint/类型、构建、候选资料及真实 tarball 负向对照、ESM/SSR、缺依赖与严格 NodeNext/Bundler 类型消费。`CI=true pnpm test:e2e --retries=0` 通过 455 项 Chromium 用例。文档收尾后重新检查格式、链接、变更记录、候选资料和本轮提交规范；原有 Demo 大于 500 KB 的非阻断提示未变。

这些规则针对当前单层、完整内嵌、规范编码的 JS 产物，不作为所有合法 source map 的通用限制；不验证完整映射语义、源文本与仓库逐字一致、所有标识符含义或全调试器兼容性。不访问 sources 文件或 URL，不下载源码，不作为任意不可信归档的安全扫描器。

全量结果见[全量回归](./full-regression.md)。旧浏览器报告和结果先备份，避免新回归覆盖旧证据。本页记录本地验收，提交/推送状态以 Git 为准，新提交远端 CI 需另行确认；未创建 PR/tag、执行 npm 发布或创建 GitHub Release。
