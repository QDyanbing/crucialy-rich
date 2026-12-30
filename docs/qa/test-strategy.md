# 测试策略

当前阶段已经包含工程冒烟测试、文档模型单测、text marks 单测、Block Type 与 operation 单测、Range/Block Selection 单测、渲染与 DOM 映射单测、React 组件 API 单测、输入 helper 单测、command 单测、history 单测、工具栏、斜杠菜单、图片、Clipboard、基础表格、Composition、快捷键、Markdown 输入规则单测和演示端到端验收。

## 单元测试

- 工具：Vitest。
- 范围：
  - 工作区冒烟测试。
  - 包入口可导入。
  - 文档模型类型、创建、类型判断、校验和规范化。
  - Bold/Italic/Underline/Strike boolean marks 与 fontSize/textColor/backgroundColor 属性 Mark 的类型、helper、校验、规范化、合并、operation 保留和 history 快照保留。
  - 字号 `8–72` 边界、属性 operation、`setFontSize` command、取消字号、安全 HTML/React 渲染和 selection 映射。
  - 十六进制颜色 sanitize、`setTextColor` command、取消文字颜色、字号与 boolean mark 组合、安全 HTML/React 渲染和 selection 映射。
  - `setBackgroundColor` command、取消背景色、与文字颜色共存、非法背景色拒绝、安全 HTML/React 渲染和 selection 映射。
  - Link Mark 类型、HTTP/HTTPS/mailto URL sanitize、target/rel 规范化、helper、校验、模型修复、节点合并、`set_link` operation、链接 command、安全渲染、选区恢复、编辑保留和 History 深拷贝。
  - paragraph、1–6 级 heading、quote、codeBlock 和 divider 模型，文本/void block 守卫、校验、规范化和 History 快照。
  - CodeBlock 纯文本约束、`setCodeBlock`、多行输入、退出与 `pre > code` 渲染。
  - Divider 的 `insert_block` / `remove_block`、`insertDivider`、前后光标删除、`hr` 渲染和选区边界。
  - 有序/无序/任务列表 schema、递归 Path、三层嵌套、语义渲染、切换 Command、checked 更新、列表项输入、Enter、Tab、Shift+Tab 和 Backspace。
  - Path、Point、RangeSelection、段落 text offset 和文本切片工具。
  - 基础渲染器、paragraph/heading/quote 语义标签、四种 boolean mark、字号、文字颜色、背景色与安全链接 HTML 输出、组合样式、HTML 序列化、DOM 与模型位置映射和选区同步。
  - React 组件 `value`、`defaultValue`、`onChange` 和 `onTransaction` 初始渲染契约。
  - Toolbar 配置、默认项、Command 状态映射、固定/悬浮渲染、位置计算、窄屏边界、命令执行与选区快照。
  - 斜杠菜单配置、过滤、触发、状态、定位、键盘导航、浮层渲染、跨 text 清理和组合命令执行。
  - 图片 schema、安全 URL、规范化、命令、块选区、渲染和本地 object URL 生命周期。
  - Clipboard parser 优先级、纯文本换行、HTML 白名单、文字标记语义标签别名及嵌套组合、安全链接 target/rel、三层嵌套普通/任务列表、Markdown 转换、HTML 表格分区/矩形化/cell 内容解析、安全图片解析和结构化 paste command。
  - table/tableRow/tableCell schema、矩形修复、递归 Path、深拷贝、语义渲染、插删表和行列增删 command。
  - 输入 helper 的普通文本输入、Backspace、Delete 和 Enter transaction。
  - Composition 状态切换、选区快照、候选更新、Backspace 后确认、取消和空确认。
  - Mark、Heading、Quote、List 与 History 快捷键统一解析、payload、字母/数字 code、浏览器冲突和组合输入保护。
  - Markdown 输入规则匹配、五类结构转换、误触发保护、transaction 和 selection。
  - Command 注册、执行、可执行判断、默认注册表、状态矩阵、四种 boolean mark command、`setFontSize`、`setTextColor`、`setBackgroundColor`、链接、Heading、Quote、带 payload 的快捷键配置与匹配、文本编辑 command 和 block 编辑 command。
  - History 快照、entry 克隆、状态工厂、记录入口、batch 合并、查询 helper、undo/redo 栈转换、快捷键识别、history command 和 Block Type 生命周期。
- 命令：`pnpm test`。

工程冒烟会读取真实 package manifests 和工作区 YAML，验证包名、构建/类型脚本及本地依赖关系；安装脚本通过隔离子进程覆盖 Node/pnpm 上下界、预发布版本、非法后缀和安装器标识。另有配置测试校验 Volta、CI 版本、Ubuntu runner 与缓存键、锁文件安装、质量步骤顺序和报告保存策略。解析 YAML 使用精确版本的 `yaml` 开发依赖，不进入发布包。

## 浏览器测试

- 工具：Playwright。
- 范围：演示页面、模型/选区/command 调试、基础编辑、文字样式、链接、Heading/Quote、CodeBlock、Divider、列表、固定/悬浮 Toolbar、斜杠菜单、URL/本地图片、图片删除、纯文本/HTML/Markdown 粘贴、HTML 文字标记别名、链接元数据、嵌套列表、表格、图片与任务列表原生粘贴、基础表格结构操作、中文组合输入、编辑快捷键、Markdown 输入规则、选区恢复和 History 往返。
- 命令：`pnpm test:e2e`。

### CI 执行与诊断

- 提交信息先于工程检查校验，基于 push / PR 的明确边界；缺失历史不会静默通过。本地完整工程检查不猜测提交范围，手动复验和恢复边界见[提交规范](../development/commit-convention.md#ci-提交范围)，专项证据见[提交门禁验收](./commit-messages.md)。
- runner 固定 `ubuntu-24.04`；命中浏览器缓存后仍安装系统依赖。升级 Playwright、runner 时需同步检查兼容性和配置回归用例。
- CI 使用 2 个 worker，单项最多重试 2 次，浏览器总时限 20 分钟；整个 Quality Gates job 最多 45 分钟。预算是上限，不保证超时或取消时一定生成完整报告。
- 本地保持默认并发、不自动重试、允许复用现有 Demo 服务；CI 不复用外部服务。
- 失败时保存截图；首次重试录制 Trace。默认本地重试为 0，因此本地失败不一定有 Trace，可用 `pnpm test:e2e --retries=1` 复现。
- 浏览器步骤成功或失败后，`Upload Playwright evidence` 上传 `playwright-report/` 和 `test-results/`，保留 7 天，上传最多 5 分钟。上游失败导致浏览器步骤跳过、任务取消时不上传；没有文件时只警告，不改写原测试结论。
- 下载产物后，可执行 `pnpm exec playwright show-report <报告目录>` 或 `pnpm exec playwright show-trace <trace.zip>` 查看。报告可能含文档文字、DOM 与图片，请勿用敏感内容作为测试数据。
- 排查时先看第一个失败步骤：浏览器依赖安装失败不等于编辑器用例失败。上传配置和门禁测试不能代替 GitHub runner 上的实际执行。

## 类型检查

- 工具：TypeScript。
- 全仓范围：根工程、packages 和演示应用，命令为 `pnpm typecheck`。
- 包级契约：逐个运行工作区项目声明的类型检查脚本，命令为 `pnpm typecheck:packages`。
- 归档消费：`pnpm test:tarballs` 在构建后真实 pack，按 manifests 提供并检查外部依赖，运行 ESM/SSR、缺依赖/开发工具不可借用反例及严格 NodeNext/Bundler 类型夹具，不使用工作区的 core/react 源码别名。复用锁定安装不代替全新 registry 安装或全 React peer 矩阵；详见[发布包验收](../development/package-artifacts.md)。

## 代码质量

- 调试映射：真实归档验证当前编译器格式、VLQ、索引和坐标，并作空映射负向对照，不证明完整语义，见[映射检查范围](../development/source-maps.md)。
- 包依赖声明：源清单、打包清单和实际消费均检查对象结构及非空 registry 范围，不把非法字段归一化后放过，见[依赖声明边界](../development/package-artifacts.md#依赖声明边界)。
- React 同伴：源/打包元数据、受限安装示例和真实消费配对分别检查；不是全版本矩阵，见[同伴契约](../development/package-artifacts.md#react-同伴契约)。
- 候选资料：`pnpm check:release`，核对包清单与当前候选声明、安装示例和安全策略，规则见[候选资料检查](../development/release-candidate.md)，不执行发布。
- 变更记录：`pnpm check:changelog`，校验章节、分类、非空条目和历史版本/日期；不证明发布状态，见[维护规则](../development/changelog.md)。
- 文档检查：`pnpm check:docs`，覆盖本地文件、Markdown 标题及显式 HTML 锚点；范围与限制见[文档维护](../development/documentation.md)。
- 代码检查：`pnpm lint`。
- 格式检查：`pnpm format:check`。
- 聚合检查：`pnpm check`。

后续每个富文本能力都应包含代码、测试、演示、文档和 QA 记录。
