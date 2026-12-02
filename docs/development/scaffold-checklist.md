# 脚手架补项清单

## 初始化历史清单

以下记录初始化时完成的工程与早期能力，不代表当前编辑器只实现到这些阶段：

- [x] MIT 协议和包许可证。
- [x] pnpm 工作区。
- [x] Node.js、pnpm、Volta 和安装前版本校验。
- [x] TypeScript 项目引用。
- [x] tsup 包构建。
- [x] Vite 演示构建。
- [x] Vitest 冒烟测试。
- [x] Playwright 端到端冒烟测试。
- [x] ESLint 和 Prettier。
- [x] commitlint、lint-staged 和 Git hooks。
- [x] GitHub Actions CI。
- [x] Issue 模板和 PR 模板。
- [x] CONTRIBUTING、SECURITY、CODEOWNERS。
- [x] Dependabot。
- [x] 初始化流程文档。
- [x] 清理生成产物命令。
- [x] CHANGELOG。
- [x] 包开源发布元信息（publishConfig、repository、各包 README 和 LICENSE）。
- [x] 文档模型第一版。
- [x] 选区第一版。
- [x] React 空编辑器外壳。
- [x] 模型演示示例切换、校验状态和规范化验收入口。
- [x] 选区演示的 path 对应 JSON 节点高亮。
- [x] 基础模型渲染和演示渲染验收。
- [x] DOM 与模型位置双向映射。
- [x] 选区双向同步第一版。

## 当前状态与范围

六个月清单第 1–24 周已完成计划内闭环，React 真实编辑、表格编辑、IME、快捷键与输入规则均已有实现及验收，不再列为未实现项。当前为 `0.1.0` 发布候选；完整进展见[根 README](../../README.md)，后续工程门禁见[文档维护](./documentation.md)和[测试策略](../qa/test-strategy.md)。

仍不包含：

- [ ] 文档站，例如 VitePress 或 Docusaurus。
- [ ] 发布流水线与自动化 npm 发布，例如 changesets 或 semantic-release。

文档目前使用仓库 Markdown 和索引管理，检查链接不等于新建文档站。独立站点、自动发布及实际 tag/npm 发布需单独确认。
