# 工程结构

本仓库按单体仓库组织，六个月清单第 1–24 周计划内工作已闭环：除工程骨架和基础编辑能力外，也已包含表格编辑、中文组合输入、快捷键、Markdown 输入规则、组件 API 与发布候选验收。当前为 `0.1.0` 发布候选，尚未创建 tag 或发布 npm 包；累计能力与限制以根 README 和功能文档为准。

```text
.
├── apps/
│   └── demo/
│       ├── src/
│       ├── package.json
│       └── vite.config.ts
├── docs/
│   ├── architecture/
│   ├── development/
│   ├── features/
│   └── qa/
├── packages/
│   ├── core/
│   │   ├── src/
│   │   ├── tests/
│   │   └── package.json
│   └── react/
│       ├── src/
│       ├── tests/
│       └── package.json
├── tests/
│   ├── smoke/
│   └── e2e/
├── scripts/
├── package.json
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── vitest.config.ts
├── playwright.config.ts
└── eslint.config.js
```

## 包职责

- `packages/core`：富文本内核包，承载 text/void/list/image/table schema、规范化、模型选区、DOM 映射、渲染、operation、Transaction、输入 helper、Command、History 和 Clipboard parser。
- `packages/react`：React 集成层，提供 `RichTextEditor`、Toolbar、斜杠菜单、图片块选区和本地图片资源 helper，并接入普通文本输入、粘贴、列表键盘行为、任务 checkbox、图片删除、command 复用和 `onTransaction` 回调。
- `apps/demo`：开发与验收入口，展示中文模型样例、文档 JSON、选区与 command 状态、基础编辑、文字样式、链接、Block Type、列表、Toolbar、图片、粘贴、基础表格和 History 流程。
- `tests/e2e`：浏览器级冒烟测试、演示验收和后续关键交互测试。
- `tests/smoke` 与 `scripts`：真实工作区/工具链/CI 配置回归、安装门禁、文档链接检查、构建包验证及清理脚本，不进入发布包。
- `docs`：架构、功能设计、测试策略和 QA 验收记录。

## 当前边界

当前仍不包含真实图片上传、图片缩放/图注、跨表格单元格选区、非连续 block 多选或复杂 history 合并；跨块 boolean mark、文字属性和链接目前只覆盖连续顶层 paragraph、heading、quote，完整输入法策略仍有待扩展。
