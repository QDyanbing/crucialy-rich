# 发布候选资料检查

当前工程处于发布候选维护阶段。包清单、安装示例与候选声明需一起维护，不能只更新包版本而留下旧的说明。

```sh
pnpm check:release
pnpm check:release --root /path/to/checkout
pnpm check:release --help
```

默认根目录固定为脚本所在仓库，不受终端当前目录影响。`--root` 可检查另一个 checkout，路径可包含空格；命令只读取文件，不改版本、重排文档、写入输入文件或运行 shell 安装示例。

## 检查范围

- 根 `package.json` 必须保持工程身份、private、MIT、稳定版本号与合法非空 Node 范围；两个公开包沿用已有版本、Node 范围、协议对齐规则。
- 两个公开包之间只允许 React 绑定通过 `dependencies` 引入 `@crucialy-rich/core@workspace:^`。漏写、反向引用、自依赖或可选覆盖会在读取候选草稿前失败。归档中的版本转换和[直接导入归属](./package-artifacts.md#直接导入归属)在构建后的真实打包步骤检查。
- 公开 React 包声明两个必需且规范化范围相同的运行时同伴。候选上下文从清单读取范围，CLI 成功时输出两项范围及必需性；不以固定默认值掩盖 peer-only 变更。
- 从候选版本定位 `docs/release-notes/<version>.md`，不回退到固定旧草稿。要求唯一一级标题 `crucialy-rich <version> 发布说明草稿`，并保留唯一的顶层引用声明：`状态：发布候选，尚未创建 Git tag、npm 发布或 GitHub Release。`。
- 发布草稿和两个包 README 具有唯一的二级“安装”章节，使用 `sh`、`shell` 或 `bash` 围栏代码块。按当前约定核对完整安装命令行，core/react 均引用候选版本；不是在任意正文中搜索版本字符串。
- 两个 README 的一级标题分别对应实际包名，React 示例中的显式 core 版本也必须同步。
- `SECURITY.md` 的唯一“版本/状态”表必须有唯一候选主/次版本行，例如 `0.1.x / 发布候选，未发布`。不把代码示例、脚本或样式文字视为有效候选行。

安装示例按现有标准逐行比较，忽略空行和独立注释，但不解释任意等价 shell 写法、续行或安装额外包的命令。当前发布草稿示例为两条独立的 core/react 命令，React 包 README 采用一条同时安装 core/react 的命令。改变示例约定时需同步校验和测试，而不是添加一条正确示例后保留旧示例。

两个 React 安装示例须使用候选范围生成完整带引号参数，例如 `'react@>=18 <20' 'react-dom@>=18 <20'`。正文提及支持范围不能代替实际安装命令中的约束。元数据保真和实际消费配对另见[React 同伴契约](./package-artifacts.md#react-同伴契约)。

三份包清单与四份文档全部可读且一致才通过。Markdown 使用现有解析器处理标题、代码块和表格；缺失、歧义或版本过期时失败，不自动修复。

## 使用与边界

`pnpm check` 在变更记录检查后、lint 前执行本命令，CI 复用同一总检查。退出 `0` 表示这些仓库资料一致，`1` 表示内容不一致，`2` 表示参数、JSON 或文件读取失败；缺失新版本草稿也会失败。

这里只核对仓库对候选的声明，不证明候选已经发布或尚未发布，不查询 npm、Git tag、GitHub Release、权限、漏洞或所有 peer 版本组合。历史 QA、其他文档中的历史版本、正文 Node/React 范围以及任意命令语义不在本次检查范围；本地链接和真实打包消费仍由各自门禁负责。

本命令不是 changesets、semantic-release 或发布流水线；不会创建 tag、改包版本、执行 npm publish 或创建 GitHub Release。正式发布时需维护者明确触发，并评估候选专用声明规则的调整，不能通过把文档改成“已发布”来绕过流程。

基线反例、只读验证和自动化范围见[候选资料验收](../qa/release-candidate.md)。
