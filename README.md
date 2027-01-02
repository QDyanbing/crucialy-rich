# crucialy-rich

自研富文本编辑内核与 React 富文本组件工程。

## 目标

- 自研富文本编辑内核，不依赖 ProseMirror、Tiptap、Lexical、Slate 作为运行时内核。
- 提供可集成的 React 富文本组件包。
- 建立可持续迭代的工程质量基础：构建、测试、类型检查、代码检查、格式化和提交规范。

## 当前阶段

Demo 外部控件现与编辑区保持一致：图片选中或组合期间不执行依赖文字上下文的文档命令，按钮、选择器及命令调试状态同步禁用；图片 History 保留，组合期间 History/规范化暂停，结束恢复。此策略属于 Demo 宿主，不改变公共 ref 的程序调用能力，见[宿主命令策略](./docs/features/component-api.md#demo-宿主命令策略)。

Markdown 输入规则已修复列表/代码转换丢失光标后正文，以及真实 Space 未进入模型的问题；格式、Unicode、单条 History 和桌面/手机键盘回归均有覆盖。具体边界见[输入规则](./docs/features/input-rules.md)。

已完成工程初始化、文档模型第一版、模型选区第一版、基础模型渲染第一版、DOM 与模型位置映射第一版、选区双向同步第一版、React 组件 API 第一版、渲染闭环验收、`insertText`、`deleteText`、`toggle_mark`、`clear_marks`、`set_link`、`set_block_type`、`splitBlock`、`mergeBlock` operation 第一版、Transaction 第一版、Operation 闭环验收、`beforeinput insertText` 第一版、Backspace 第一版、Delete 第一版、Enter 第一版、基础编辑闭环验收、Command 基础接口、文本编辑命令、Block 编辑命令、Bold 命令、Italic 命令、Underline 命令、Strike 命令、Inline Code 命令、清除格式命令、Heading 命令、Quote 命令、Mark 切分与合并第一版、Bold/Italic 闭环验收、Underline/Strike 闭环验收、标题和引用闭环验收、五种 boolean mark 叠加规则、mark 快捷键映射、Command 状态读取、Command 闭环验收、History 撤销/重做第一版、连续输入合并第一版、撤销重做快捷键第一版、text marks 属性模型、字号闭环、安全文字颜色与背景色闭环、文字属性综合验收、Link Mark 模型以及链接设置/取消 command 第一版。

当前 React 组件已支持通过 `value` / `defaultValue` 展示文档模型，普通文本输入、非折叠删除选区、选区 Enter 分段、段首 Backspace 合并和段尾 Delete 合并会优先复用 command；组件会通过 `onTransaction` 暴露真实输入 transaction。演示页按钮命令和真实输入都会记录 history，并支持撤销、重做、Ctrl/Meta + Z、Ctrl/Meta + Shift + Z、Ctrl/Meta + Y、连续 typing 合并和 undoStack/redoStack 状态查看。

命令式 ref 已补齐无旧文字选区的事务提交与合法选区回退；getSelection、扩展上下文和通知范围分别复制，不通过 Range 引用污染宿主或其他回调。受控模式仍等待回传 value，只读仍允许宿主主动调用命令，History/图片高亮仍由宿主管理。兼容性与引用边界见[命令与通知快照](./docs/features/component-api.md#命令与通知快照)。

非折叠选区编辑已支持同一文本容器内跨 text 节点、跨连续顶层 paragraph、heading、quote、codeBlock，以及同一表格单元格内的连续 paragraph。输入替换、Backspace、Delete、Enter、选区映射和 History 往返共用 `delete_text` / `delete_range` operation；跨列表项、跨单元格、进出表格、图片和分隔线等结构边界暂不参与范围删除。

折叠 Backspace/Delete 已改为整簇删除，避免拆坏 emoji、组合重音、旗帜和 ZWJ 序列，也支持同一容器内跨格式叶子；修正 Delete 在中间文字叶子末尾提前合并下一段的问题。Point 与显式范围仍使用 UTF-16 offset，运行时须提供 `Intl.Segmenter`，具体边界见[字素删除](./docs/features/input.md#字素删除与-utf-16)。

可取消的原生 `beforeinput deleteContentBackward/Forward` 也已接入共享删除管线，无 keydown 时仍通过模型事务更新文字、范围或已选图片。新增可选 `onNativeBeforeInput` 供宿主观察和取消原始事件，键盘删除不重复入 History；不支持的类型、不可取消事件及真实设备验收限制见[原生删除意图](./docs/features/input.md#原生删除意图)。

原生 `insertParagraph` 已复用 Enter 的分段规则；Shift+Enter 与原生 `insertLineBreak` 在块内插入 LF，不拆列表项或退出代码块，且独立记录 History。事务类型新增 `insertLineBreak`，穷尽 switch 的集成需补分支；宿主 CSS 须保留文字换行，详见[换段与软换行](./docs/features/input.md#换段与软换行)。

History 新增可选 `mergePolicy: "adjacent"`：连续 typing 保持合并，光标跳变、表格换格、选区替换及撤销后的新输入可独立撤销。Demo 已启用；Core 默认仍保留相同非空 batch 的既有合并规则，策略由宿主选择，具体边界见 [History 文档](./docs/features/history.md)。

History 状态创建、空事务、追加和合并均隔离旧 entry，保留的旧状态不会因新分支修改而被污染；嵌套模型、事务和撤销/重做结果已有 Core、React 与构建产物验证。栈顶查询仍返回当前 entry 引用，不是可随意修改的副本；复制成本与保留快照总量有关，详见[状态引用与隔离](./docs/features/history.md#状态引用与隔离)。

原生复制和剪切已接入模型：默认输出纯文本，可通过 `clipboardFormat="html"` 同时输出安全文字格式与文本块，支持只读、正文、单列表项和同 cell 段落。同层跨列表项可保留无序/有序/任务结构、起始编号和选区内嵌套内容；单项片段仍按段落输出，跨不同列表或层级回退完整纯文本。同一表格同一行跨 cell 或完整连续行可保留表格结构、多段 cell 与文字格式，部分跨行/跨表仍回退纯文本，不引入矩形选择。剪切仅处理已有删除命令支持的范围，并作为独立 History 记录，不支持跨项或跨 cell 剪切。写入失败或命令不可用时不删除；Demo 提供中文格式选择、“列表复制”和“表格复制”样例，详见[复制与剪切](./docs/features/copy-cut.md)。

两端位于顶层文本块时，HTML 复制还可保留中间完整选中的列表、表格、分隔线和安全图片引用，裁剪首尾并保持块顺序、编号和任务状态。图片仅写出 ready、无凭据的 HTTP/HTTPS 引用、alt 和正安全整数尺寸；blob/loading/error、非法源块或端点进出结构内部仍回退纯文本。不复制图片文件、不验证资源可达性、不扩大跨结构剪切。Demo 提供中文“混合结构复制”和“图文复制”样例。

HTML 模式还支持复制已选中的单张安全图片：复用受控 `blockSelection`，根聚焦且 DOM 选区归属合法时输出图片 HTML 与空纯文本，不复制邻段或遗留选中文字。可编辑模式可剪切单图，复用 `deleteImage`，全部格式写入成功才删除；剪切和随后粘贴分别进入独立 History。默认 plain 不输出图片，只读不执行模型剪切，块选区与焦点由宿主管理。详见[单图剪切](./docs/features/copy-cut.md#单图剪切)。

History 现可选保存图片块选区：把 React 图片删除/剪切事务的 `beforeBlockSelection` 传给快照第三参数，撤销结果可同时恢复图片与高亮，重做清除块选区并恢复文字光标。Demo 已接通按钮和快捷键，图片选中时隐藏旧文字悬浮工具栏；不内置 History，也不改变复制的焦点、安全规则。详见[块选区恢复](./docs/features/history.md#块选区恢复)。

DOM 选区映射已修正元素子节点偏移、同一文字叶子的拆分 Text 前缀和任务 checkbox 索引：复制/剪切、输入、ref 与受控光标恢复共用正确位置，不再把整段元素选区误当作一个字符，也不把光标截到第一个 Text 节点末尾。原有结构范围和模型内容来源不变，详见[DOM 偏移规则](./docs/features/selection-sync.md#dom-偏移规则)。

同步扩展失败已有统一边界：Command 查找/guard/execute 异常返回失败或不可用，工具栏异常项禁用且不影响正常项；键盘失败不再继续旧删除 fallback。剪贴板源读取、parser 或直接过滤回调异常中止本次解析，正常候选拒绝仍可降级。宿主回调、异步错误和插件副作用不由此回滚，详见[扩展异常边界](./docs/features/command.md#扩展异常边界)及[粘贴失败规则](./docs/features/paste.md#读取与回调异常)。

粘贴也复用范围删除计划：纯文本、HTML、Markdown 支持连续顶层文本块替换，纯文本支持同 cell 跨段落替换，并保留一次撤销/重做与光标恢复。表格二维 TSV 填充只在折叠光标下执行；选中 cell 内文字后粘贴 TSV 只替换选区，不覆盖邻格。

同一普通、有序或任务列表项内已支持纯文本插入、选区替换和多行拆项，覆盖最多三层嵌套路径。粘贴保留编号、边界格式、任务状态和已有子列表，空行保留为空项；跨列表项及列表内 HTML/Markdown block 粘贴仍未支持。

React 原生粘贴会按当前 Command 能力选择格式：普通顶层块保留 Markdown/HTML 优先级，CodeBlock、列表与 cell 可降级到剪贴板实际提供的纯文本。无可用格式或选区不受支持时阻止默认 DOM 写入，不新增 History；宿主 `onPaste` 接管与只读行为保持独立。

CodeBlock 多行粘贴保留在单个纯文本代码块内，统一 CRLF/CR 为 LF，保留缩进、制表符、空行、末尾换行和字面标签，不触发 Enter 的退出规则。正反向选区替换、归一化后的光标、一次撤销/重做与继续输入均有 Core、React、Chromium 和包产物验证。

带已识别 Office HTML 标记的剪贴板只使用实际提供的纯文本，不导入 Word/Excel 富格式；缺失或空纯文本时保持选区内容不变。支持正文、代码块、列表及 cell 的既有纯文本规则，具体标记、API 行为和兼容性边界见[粘贴文档](./docs/features/paste.md#office-降级)。

HTML／Markdown 普通段落的图文混排已支持按原顺序拆成文字段落和独立图片块，包括行内包装图片、连续图片及图片结尾。保留文字样式、安全图片属性、范围替换和单次 History；不引入行内图片、图片链接或文字环绕，也不扩展列表／cell 的富片段插入范围。

五种 boolean mark、字号、文字颜色、背景色与 Link Mark 已支持跨连续顶层 paragraph、heading、quote，以及同一列表项或同一表格单元格内的连续 paragraph 应用和取消；command 会把范围拆成逐文本容器 operation，并在同一 transaction 中统一状态、恢复正向或反向选区。CodeBlock、void block、跨列表项和跨单元格选择仍是样式范围边界。

清除格式已接入默认 Command Registry 和 React Toolbar，可在一次 transaction 中移除选区内全部 boolean mark、文字属性和链接；支持单块、跨连续顶层文本块、同一列表项、同一表格单元格内的连续 paragraph、正反向选区、折叠光标后续纯文本输入及 History 撤销/重做。

text marks schema 当前支持 `bold`、`italic`、`underline`、`strike` 和 `code` 共存，五种 boolean mark 均已完成 command、renderer、Toolbar 和 history 闭环。第 11 周已完成 `8–72px` 字号、安全文字颜色与背景色，以及三种属性的跨 text、反向选区、默认注册表和混合样例验收；颜色只接受 `#RGB` / `#RRGGBB`，并统一规范化为小写六位格式。

第 12 周链接闭环已完成：包括结构化 Link Mark、HTTP/HTTPS/mailto URL sanitize、target/rel 白名单、`set_link` operation、`setLink` / `unsetLink` command、`core.link` 功能命名空间、统一链接选区状态读取、安全 `<a>` 渲染、编辑态点击拦截、只读态原生跳转、菜单选区快照与恢复、History 生命周期以及中文创建/编辑/取消验收样例。

Demo 链接弹层已补齐保存范围的文档归属和失效清理，确认状态与执行读取同一范围；编辑、撤销重做或图片选择后不会沿用旧会话。打开聚焦地址，输入框 Enter 确认、Escape 关闭，成功后可直接续编；取消/组合保护、原生 Tab 进出和正反向跨块 History 均有覆盖。这是宿主 UI，不新增公开链接组件，具体接入见[链接弹层规则](./docs/features/link.md#弹层选区恢复)。

第 13 周“标题和引用闭环”已全部完成：文档模型可表达 paragraph、1–6 级 heading 和 quote；Heading 与 Quote 均完成语义渲染、默认 command、单块/多块类型切换、History 往返、中文混合块 Demo 和浏览器验收，跨块正向/反向选区不会丢失文字、marks 或选区方向。

Quote 内按 Enter 会保留引用格式分段；空 Quote 再按 Enter 则原地退出为正文。选区 Enter 清空 Quote 后同样退出，并可通过 History 撤销、重做。

第 14 周“代码块和分割线闭环”已全部完成：CodeBlock 使用纯文本模型与 `pre > code` 语义渲染，支持 command 切换、多行输入和双 Enter 退出；Divider 使用 void block 模型与 `hr` 渲染，支持在光标处分割并插入、相邻 Backspace/Delete 删除、History 往返和中文混合样例。

第 15 周“有序和无序列表闭环”已全部完成：模型支持 bulletList、orderedList 和 listItem，渲染输出 `ul/ol/li`，支持段落与列表切换、列表类型互换、列表项输入、Enter 分裂、空项 Enter 退出、History 和中文浏览器验收。

第 16 周“列表缩进和任务列表闭环”已全部完成：支持最多三层嵌套列表、Tab/Shift+Tab 缩进与反缩进、列表项开头 Backspace、嵌套项 Enter、taskList/taskItem checked 模型、任务列表切换、checkbox 状态持久化、History 和中文浏览器验收。

第 17 周“工具栏闭环”已全部完成并继续扩展：React 包提供 Toolbar 配置、Command 状态映射、包括行内代码在内的默认按钮、固定工具栏、悬浮工具栏、选区位置计算与点击前选区快照；Demo 支持固定/悬浮模式开关、真实命令执行、History 和中文浏览器验收。

工具栏已补齐文档/命令归属校验、执行前快照与一次性消费、取消及失败恢复；重渲染会刷新同一可变 Registry 的状态。可选 `disabled` 已接入 Demo 组合输入期间的固定/悬浮按钮，恢复后不复活旧手势；它不是全局只读锁。宿主需保持文档/payload 引用稳定，具体事件、状态刷新与 History 接入见[工具栏契约](./docs/features/toolbar.md#选区恢复)。

工具栏现提供单 Tab 入口、左右键回绕、Home/End 和 RTL；焦点移动不编辑文档，Enter/Space 原生激活各提交一次命令。键盘操作先释放旧指针选区，兼容动态禁用、配置重排和 SSR 水合；中文按钮在窄条中保持单行并横向滚动。Tab 顺序及 onCommandCancel 扩展通知的接入变化见[工具栏键盘导航](./docs/features/toolbar.md#键盘导航)。

第 18 周“斜杠菜单闭环”已全部完成：React 包提供 Slash Command 配置校验、默认块命令目录、中文/英文关键词过滤、paragraph 折叠光标触发识别、浮层定位、Escape 关闭、上下键循环选择和 Enter/鼠标执行；`/query` 清理与目标命令合并为一个 Transaction，支持跨 mark 文本节点和一次撤销。

斜杠菜单已补齐执行前触发文字/精确范围校验、执行事件与导航快照隔离，以及同树多实例 DOM ID。Demo 的输入法候选键盘/点击不执行菜单，带修饰键操作不被菜单接管，Shift+Enter 仍为软换行。校验不比较文档身份或当前光标，宿主仍负责刷新菜单；接入与内部 ID 变化见[斜杠菜单契约](./docs/features/slash-menu.md#执行前校验)。

第 19 周“图片闭环”已全部完成：core 支持安全 ImageNode、URL 清洗、校验/规范化、语义化 `img` 渲染、`insertImage` / `deleteImage` 命令和独立 BlockSelection；React 支持图片点击选中、Backspace/Delete 删除及本地 object URL 预览，Demo 提供中文 URL、本地和删除流程，真实上传由外部接入。

本地资源创建已补齐 URL 能力、分配异常、MIME 与 blob 结果检查；清理绑定原适配器并隔离释放异常，最多尝试一次，不保证失败适配器实际释放成功。Demo 不在无效上下文或组合期间分配资源，失败后可重选同一文件；文件内容验证、上传与持久化仍由宿主提供，见[本地文件契约](./docs/features/image.md#本地文件)。

浮层已补齐无效几何保护、上下边界限制和 Slash 活动项局部滚动。Demo 监听滚动、resize、选区及焦点并合帧更新锚点；空结果 Enter 继续分段，Tab/Shift+Tab 退出菜单，输入法 keyCode 229 不执行编辑命令。两种 Slash 菜单新增可选 `disabled`，组合期间禁用；React 包本身不接管全局监听，详见[浮层职责](./docs/features/slash-menu.md#当前边界)。本地图片修复重渲染提前释放，成功 URL 在 Demo 卸载时回收，History 撤销/重做仍可读取；生命周期限制见[本地文件](./docs/features/image.md#本地文件)。

第 20 周“粘贴闭环”已全部完成并继续扩展：core 提供可扩展 Clipboard parser、Markdown/HTML/纯文本优先级、安全 HTML 白名单和 `paste` 命令；纯文本换行转换为 paragraph，结构化内容保留标题、引用、代码块、行内代码、分隔线、marks、三层普通/任务列表、安全图片和顶层表格，`b/i/u/s/strike/del/code` 与白名单内的 `font-weight`、`font-style`、`text-decoration` 会规范化为已有文字标记，安全链接保留白名单内的 target/rel，行内样式保留安全字号、文字色和背景色，有序列表保留安全整数起始编号。React 通过 `onPaste` 生成统一 Transaction，Demo 与 Playwright 覆盖三种中文粘贴流程及 HTML/Markdown 行内代码与分隔线、HTML 标记别名、行内 mark 样式、链接元数据、嵌套列表与续编编号、表格、图片、任务列表导入。

第 21 周“基础表格闭环”已全部完成：core 支持 table/tableRow/tableCell 模型、矩形结构校验与修复、完整模型 Path、语义渲染、默认 3×3 插入、整表删除以及行列增删命令；Demo 和 Playwright 提供中文验收流程。

第 22 周“表格编辑闭环”已全部完成并继续扩展：单元格支持文字输入、删除、Enter 分段和段落边界合并，也支持同一 cell 内跨段落的选区删除、输入替换、中文组合输入及选区 Enter；core 提供 CellSelection、当前 cell 定位、`set_table_cell_text` 与 TSV 网格粘贴；React 支持 cell 点击回调和可控高亮，Demo 显示当前 cell path，Playwright 覆盖编辑及 History 往返。

表格内已支持 Tab／Shift+Tab 按行前后换格并同步光标和高亮，不改文档、不新增 History、不自动扩表；源选区可为同一 cell 的多段范围，首尾无目标时保留浏览器默认行为。Core 导出 `getAdjacentCellSelection` 供宿主查询，多实例 React 编辑器只读取各自根节点内的 DOM 选区。

第 23 周“键盘与输入法闭环”已全部完成并继续扩展：支持 Composition 状态与中文候选词单次提交、boolean mark、标题、引用、列表和撤销重做统一快捷键解析，以及 paragraph 开头的标题、列表、引用和代码块 Markdown 输入规则。

Composition 已补齐状态/通知选区隔离、宿主取消、同一结束事件的 React 回退去重，以及文档替换/只读/块选区后的旧会话清理。受控 value 的文档引用在组合期间须保持稳定；语义相同的新对象也视为替换，不把旧候选写入新文档。History batch 和公开 API 不变，真机事件序列边界见[中文输入法](./docs/features/ime.md)。

编辑区交互已补齐点击取消、模型路径与最近实例校验，任务 checked 以模型为准，只读/组合期间禁用复选框。内嵌控件和嵌套实例不借用外层文字 Range，控件获焦时暂缓选区回写；Demo 支持空格连续勾选，每次单独进入 History。前后快照、受控回传及焦点限制见[编辑区交互](./docs/features/editor-interactions.md)。

第 24 周“组件 API、集成回归与发布闭环”已全部完成：`RichTextEditor` 提供 Command Registry 和 ref API，core/react 已形成 `0.1.0` ESM 发布产物，全量回归、Demo 示例索引、中文文档中心和发布说明草稿均已完成。当前 `0.1.0` 发布候选已就绪，尚未创建 tag 或发布 npm 包。

## 技术栈

| 分类       | 工具                              | 用途                                                    |
| ---------- | --------------------------------- | ------------------------------------------------------- |
| 运行时     | Node.js 22.14.0                   | 本地开发、脚本和 CI 运行时                              |
| 包管理     | pnpm 8.6.11                       | 工作区依赖管理                                          |
| 版本钉定   | Volta                             | 固定 Node.js 和 pnpm 版本                               |
| 语言       | TypeScript 5.8                    | 包和演示应用类型系统                                    |
| 包构建     | tsup 8.5                          | `packages/core`、`packages/react` 的 ESM 和类型声明构建 |
| 演示构建   | Vite 6.3                          | `apps/demo` 的开发服务和生产构建                        |
| 演示界面   | React 18.3                        | 演示调试页面运行时                                      |
| 单元测试   | Vitest 3.2                        | 工作区和包入口冒烟测试                                  |
| 端到端测试 | Playwright 1.52                   | 演示页面浏览器冒烟测试                                  |
| 代码检查   | ESLint 9、typescript-eslint       | TypeScript、脚本和配置文件检查                          |
| 格式化     | Prettier 3.5                      | 统一代码、文档和配置格式                                |
| 提交检查   | commitlint、lint-staged、Git 钩子 | 提交信息和暂存文件质量门禁                              |
| CI         | GitHub Actions                    | 安装、检查、构建和端到端冒烟测试                        |
| 依赖维护   | Dependabot                        | 定期检查 npm 和 GitHub Actions 更新                     |

## 工程结构

```text
.
├── apps/demo              # Vite + React 调试演示
├── docs                   # 架构、开发和 QA 文档
├── packages/core          # 富文本内核模型、选区、基础渲染、DOM 映射、选区同步和 operation
├── packages/react         # React 集成包和 RichTextEditor 组件 API
├── tests/e2e              # Playwright 端到端冒烟测试
├── eslint.config.js       # ESLint 扁平配置
├── playwright.config.ts   # Playwright 配置
├── tsconfig.base.json     # TypeScript 基础配置
└── vitest.config.ts       # Vitest 配置
```

## 本地开发

```sh
pnpm install
pnpm hooks:install
pnpm test:e2e:install
pnpm dev
```

常用命令：

- `pnpm build`：构建工作区内可构建项目。
- `pnpm clean`：按固定白名单清理构建、测试和报告产物；异常路径会阻断。
- `pnpm clean --dry-run`：仅预览生成目录，不删除文件；边界与恢复方式见[生成产物清理](./docs/development/cleanup.md)。
- `pnpm test`：运行 Vitest 冒烟测试。
- `pnpm test:e2e`：运行 Playwright 演示页面冒烟测试。
- `pnpm test:e2e:install`：安装本地 Playwright Chromium。
- `pnpm test:e2e:install:deps`：安装 Playwright Chromium 和 Linux 系统依赖。
- `pnpm test:packages`：验证已构建公开包的运行时导出与类型声明。
- `pnpm test:tarballs`：先构建再执行。按包核对 JS 和类型声明的[直接导入归属](./docs/development/package-artifacts.md#直接导入归属)，验证 [React 同伴契约](./docs/development/package-artifacts.md#react-同伴契约)、ESM/SSR、四组缺依赖反例及 NodeNext/Bundler 类型消费。
- 归档内 source map 还会检查编码、索引、源码/产物坐标与负向对照；范围见[调试映射验收](./docs/development/source-maps.md)，不等于完整语义或调试器认证。
- `pnpm typecheck`：运行全仓 TypeScript 类型检查。
- `pnpm typecheck:packages`：逐个验证工作区项目声明的类型检查脚本。
- `pnpm lint`：运行 ESLint。
- `pnpm format`：格式化仓库文件。
- `pnpm format:check`：检查格式化状态。
- `pnpm check`：聚合格式检查、代码检查、类型检查、单测和构建。
- `pnpm check:all`：运行 `pnpm check` 和端到端冒烟测试。
- `pnpm check:docs`：离线验证本地文档/图片链接、中文标题与显式锚点。
- `pnpm check:changelog`：只读检查变更记录的章节、分类、条目和历史版本日期；规则见[变更记录维护](./docs/development/changelog.md)。
- `pnpm check:release`：只读核对候选包清单、发布草稿、包 README 和安全策略；不执行发布，见[候选资料检查](./docs/development/release-candidate.md)。
- `pnpm check:commits --from "$BASE_SHA" --to "$HEAD_SHA"`：使用完整 SHA 单独校验增量提交信息，不包含在普通 `pnpm check` 中。

## 质量门禁

CI 使用固定 Ubuntu 24.04 runner；浏览器回归限制并发，并保留 7 天报告及失败截图/重试 Trace。执行预算、下载方式和上游失败边界见[测试策略](./docs/qa/test-strategy.md#ci-执行与诊断)。

本地提交前建议执行：

```sh
pnpm check
pnpm test:e2e
```

`pnpm check` 包含：

- `pnpm format:check`
- `pnpm check:docs`
- `pnpm check:changelog`
- `pnpm check:release`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm typecheck:packages`
- `pnpm test`
- `pnpm build`
- `pnpm test:packages`
- `pnpm test:tarballs`

执行 `pnpm hooks:install` 后：

- `pre-commit` 使用 lint-staged 检查暂存文件。
- `commit-msg` 使用 commitlint 校验 Conventional Commits。

CI 也会校验 push / PR 的新增提交信息，避免只依赖本地 hook。首次推送会包含根提交，历史无法确认时失败；手动范围、恢复选项及退出码见[提交规范](./docs/development/commit-convention.md#ci-提交范围)。

提交检查会隔离继承的外部 Git 仓库/对象/历史位置，兼容 worktree 和裸仓库；保留认证及运行时配置。warning 会逐条显示并汇总，但不阻断提交。显式恢复与 partial clone 离线限制见 [Git 子进程上下文](./docs/development/commit-convention.md#git-子进程上下文)。

## 暂不包含

- 协同编辑
- 权限系统
- 评论系统
- 复杂 history 合并策略
- 服务端历史版本
- 服务端存储

## 文档入口

- [完整文档中心](./docs/README.md)
- [工程结构](./docs/architecture/project-structure.md)
- [环境要求](./docs/development/environment.md)
- [初始化流程](./docs/development/initialization-flow.md)
- [文档维护](./docs/development/documentation.md)
- [发布包验收](./docs/development/package-artifacts.md)
- [脚手架补项清单](./docs/development/scaffold-checklist.md)
- [文档模型](./docs/features/model.md)
- [文字标记模型](./docs/features/marks.md)
- [文字属性 Mark](./docs/features/text-style.md)
- [Link Mark](./docs/features/link.md)
- [Block Type 设计](./docs/features/block-type.md)
- [多块 Block Type 切换规则](./docs/features/block-type-boundaries.md)
- [Heading 标题](./docs/features/heading.md)
- [Quote 引用块](./docs/features/quote.md)
- [CodeBlock 代码块](./docs/features/code-block.md)
- [Divider 分隔线](./docs/features/divider.md)
- [有序和无序列表](./docs/features/list.md)
- [选区](./docs/features/selection.md)
- [基础渲染](./docs/features/render.md)
- [选区双向同步](./docs/features/selection-sync.md)
- [组件 API](./docs/features/component-api.md)
- [Operation](./docs/features/operation.md)
- [输入事件](./docs/features/input.md)
- [中文输入法](./docs/features/ime.md)
- [编辑快捷键](./docs/features/shortcuts.md)
- [Markdown 输入规则](./docs/features/input-rules.md)
- [Command 系统](./docs/features/command.md)
- [History 记录与撤销重做](./docs/features/history.md)
- [工具栏](./docs/features/toolbar.md)
- [编辑区交互](./docs/features/editor-interactions.md)
- [斜杠菜单](./docs/features/slash-menu.md)
- [图片](./docs/features/image.md)
- [粘贴](./docs/features/paste.md)
- [复制与剪切](./docs/features/copy-cut.md)
- [基础表格](./docs/features/table.md)
- [提交规范](./docs/development/commit-convention.md)
- [测试策略](./docs/qa/test-strategy.md)
- [脚手架验收基线](./docs/qa/scaffold-acceptance.md)
- [第 1 周 QA](./docs/qa/week-01.md)
- [第 2 周 QA](./docs/qa/week-02.md)
- [第 3 周 QA](./docs/qa/week-03.md)
- [第 4 周 QA](./docs/qa/week-04.md)
- [第 5 周 QA](./docs/qa/week-05.md)
- [第 6 周 QA](./docs/qa/week-06.md)
- [第 7 周 QA](./docs/qa/week-07.md)
- [第 8 周 QA](./docs/qa/week-08.md)
- [第 9 周 QA](./docs/qa/week-09.md)
- [第 10 周 QA](./docs/qa/week-10.md)
- [第 11 周 QA](./docs/qa/week-11.md)
- [第 12 周 QA](./docs/qa/week-12.md)
- [第 13 周 QA](./docs/qa/week-13.md)
- [第 14 周 QA](./docs/qa/week-14.md)
- [第 15 周 QA](./docs/qa/week-15.md)
- [第 16 周 QA](./docs/qa/week-16.md)
- [第 17 周 QA](./docs/qa/week-17.md)
- [第 18 周 QA](./docs/qa/week-18.md)
- [第 19 周 QA](./docs/qa/week-19.md)
- [第 20 周 QA](./docs/qa/week-20.md)
- [第 21 周 QA](./docs/qa/week-21.md)
- [第 22 周 QA](./docs/qa/week-22.md)
- [第 23 周 QA](./docs/qa/week-23.md)
- [第 24 周 QA](./docs/qa/week-24.md)
- [工具栏闭环验收](./docs/qa/toolbar.md)
- [编辑区交互验收](./docs/qa/editor-interactions.md)
- [命令式 ref 与范围通知验收](./docs/qa/ref-command.md)
- [斜杠菜单闭环验收](./docs/qa/slash-menu.md)
- [图片闭环验收](./docs/qa/image.md)
- [粘贴闭环验收](./docs/qa/paste.md)
- [复制与剪切验收](./docs/qa/copy-cut.md)
- [基础表格闭环验收](./docs/qa/table-basic.md)
- [表格编辑闭环验收](./docs/qa/table-editing.md)
- [输入法、快捷键与输入规则闭环验收](./docs/qa/ime-shortcuts-input-rules.md)
- [0.1.0 全量回归](./docs/qa/full-regression.md)
- [0.1.0 发布验收](./docs/qa/release.md)
- [0.1.0 发布说明草稿](./docs/release-notes/0.1.0.md)
- [基础列表闭环验收](./docs/qa/list-basic.md)
- [列表增强闭环验收](./docs/qa/list-advanced.md)
- [代码块和分割线闭环验收](./docs/qa/code-block-divider.md)
- [标题和引用闭环 QA](./docs/qa/block-type.md)
- [模型 QA](./docs/qa/model.md)
- [文字标记 QA](./docs/qa/marks.md)
- [Bold/Italic 闭环验收](./docs/qa/bold-italic.md)
- [Underline/Strike 闭环验收](./docs/qa/underline-strike.md)
- [文字属性闭环验收](./docs/qa/text-style.md)
- [链接闭环验收](./docs/qa/link.md)
- [选区 QA](./docs/qa/selection.md)
- [基础渲染 QA](./docs/qa/render.md)
- [选区同步 QA](./docs/qa/selection-sync.md)
- [Operation QA](./docs/qa/operation.md)
- [输入事件 QA](./docs/qa/input.md)
- [Command QA](./docs/qa/command.md)
- [History QA](./docs/qa/history.md)
- [变更记录](./CHANGELOG.md)

## 反馈入口

- [贡献指南](./CONTRIBUTING.md)
- [缺陷报告](./.github/ISSUE_TEMPLATE/bug_report.yml)
- [需求建议](./.github/ISSUE_TEMPLATE/feature_request.yml)
- [工程任务](./.github/ISSUE_TEMPLATE/task.yml)
- [PR 模板](./.github/PULL_REQUEST_TEMPLATE.md)
- [安全策略](./SECURITY.md)
- [CODEOWNERS](./.github/CODEOWNERS)

## 许可证

[MIT](./LICENSE)
