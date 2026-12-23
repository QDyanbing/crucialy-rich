# @crucialy-rich/react

crucialy-rich 编辑内核的 React 集成包，对外暴露可集成的 React 富文本组件。

> 当前已完成基础编辑、列表、Toolbar、斜杠菜单、图片、粘贴、表格单元格编辑、中文输入法、编辑快捷键和 Markdown 输入规则。所有输入和命令都通过 transaction 更新文档。

## 安装

```sh
pnpm add @crucialy-rich/react@^0.1.0 @crucialy-rich/core@^0.1.0 'react@>=18 <20' 'react-dom@>=18 <20'
```

`react` 与 `react-dom` 为同伴依赖，需要宿主项目自行安装（支持 `>=18 <20`）。
运行环境要求 Node.js `>=22.14.0 <23`。

## 使用

```tsx
import { RichTextEditor } from "@crucialy-rich/react";
import { createDocument, createParagraph, createText } from "@crucialy-rich/core";

const value = createDocument([createParagraph([createText("你好，crucialy-rich。")])]);

export function Demo() {
  return (
    <RichTextEditor
      contentEditable
      label="编辑器"
      onChange={(nextValue) => {
        console.log(nextValue);
      }}
      value={value}
    />
  );
}
```

`RichTextEditor` 当前支持：

- `value`：受控文档。
- `defaultValue`：非受控初始文档。
- `onChange`：输入后输出最新文档。
- `selection` / `onSelectionChange`：受控模型选区和输入后的选区回调。
- `cellSelection` / `onCellSelectionChange`：受控单元格选中态和点击 cell 后的路径回调。
- `onTransaction`：输入后输出 before、after、transaction、inputType 和输入前后 selection；普通文本输入会带有 `batch: "typing"`。
- `onCompositionStateChange`：输出独立的输入法状态/Range 快照，宿主修改通知不影响内部会话；确认候选词后只提交一次 transaction。宿主取消 end 会清理会话但不提交，同一个 compositionend 的 React beforeinput 回退不重复写入。
- 组合会话绑定开始时的文档引用，文档换引用、切只读或选中块后取消；受控 value 在未编辑时需保持引用稳定。只更新回调、Registry 或文字 selection 不改变起始锚点，History composition batch 规则不变，具体取消语义与真机限制见[中文输入法](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/ime.md)。
- `commandRegistry`：允许宿主提供自定义 Command 注册表，内部输入和 ref 共用该注册表。
- `ref`：暴露 `focus`、`getElement`、`getDocument`、`getSelection` 和 `executeCommand`。
- ref 的 getter 与命令只使用合法的当前 DOM/受控范围；getSelection 每次返回独立 Range/path，命令上下文和 before Range 也独立捕获。无旧文字选区的成功命令可提交事务，例如用明确 payload 删除图片；通知省略 beforeSelection，不伪造旧光标。
- 命令结果与事务/选区回调的 Range 互相隔离，单次通知修改不污染其他通知或 ref 返回结果；文档/事务/payload 不因此深拷贝。泛用 ref 不代管块高亮、History 或焦点，只读仍允许宿主主动执行命令，完整边界见[命令与通知快照](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/component-api.md#命令与通知快照)。
- `contentEditable`：开启普通文本输入、Backspace、Delete、Enter、列表 Tab 和 Shift+Tab。
- 输入事件：通过模型 transaction 更新文档，并在输入后回传稳定模型选区；普通文本输入、非折叠删除选区、选区 Enter 分段和段首 Backspace 合并复用 core command。
- HTML/Markdown 文字粘贴：原生 paste 会保留 `b/i/u/s/strike/del/code` 与 Markdown 反引号对应的 boolean mark 组合，并输出 `insertFromPaste` transaction。
- HTML 行内样式粘贴：原生 paste 会保留 `8–72px` 整数字号、十六进制文字色与背景色，并从白名单内的 `font-weight`、`font-style`、`text-decoration` 推断 boolean mark；合法重置值可清除继承 mark，非法值降级省略，列表和表格中的样式复用同一规则。
- HTML 链接粘贴：安全链接会保留白名单内的 `target` 和 `rel`，非法可选属性降级省略，并通过同一 `insertFromPaste` transaction 提交。
- HTML 列表粘贴：有序、无序和任务列表会保留最多三层的直接子列表，每层有序列表保留安全整数 `start`，选区落在最深的最后项末尾。
- 分隔线粘贴：原生 HTML `<hr>` 和 Markdown 水平分隔线映射为 Divider，来源属性不会进入模型，选区落在分隔线后的可编辑位置。
- 任务列表：checkbox 点击通过 `set_task_item_checked` transaction 写回 `checked`，并进入宿主的 History 流程；HTML checkbox 列表可通过原生 paste 导入。
- 图片：支持 URL/本地 object URL 插入、块选区、删除和安全 HTML 图片粘贴。
- `createLocalImageResource` 校验完整 image MIME 与 blob 分配结果；URL 能力不可用或分配失败返回 undefined。清理绑定原适配器/原 URL，重复或重入只尝试一次，释放异常不向外传播且不重试；这不代表保证释放成功、解码文件或提供上传服务，详见[本地文件](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/image.md#本地文件)。
- 表格：支持单元格内输入、删除、Enter、Backspace/Delete 段落合并、点击高亮、纯文本 TSV 填充和顶层 HTML 表格粘贴。
- 快捷键：支持 Mod+B/I/U、Mod+Shift+X、Mod+Alt+0–6、Mod+Shift+7/8/9；History 快捷键继续由宿主状态接管。
- Backspace/Delete 键盘入口按完整字素删除 emoji/组合序列，跨格式边界不误合并下一段，生成一个独立事务。受控、只读、宿主拦截、IME 与多实例保护保持原行为；仍需运行时 `Intl.Segmenter`，见[字素删除](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/input.md#字素删除与-utf-16)。
- 原生可取消 `beforeinput deleteContentBackward/Forward` 复用文字、范围和图片删除，不依赖 keydown；新增 `onNativeBeforeInput?: (event: InputEvent) => void` 观察/取消原始 DOM 事件，与 React `onBeforeInput` 分离。监听器随 props 更新、卸载清理，键盘路径不重复记录；不可取消、按词/软行等类型与真实设备边界见[原生删除意图](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/input.md#原生删除意图)。
- 原生 `insertParagraph` 使用现有 Enter 规则；Shift+Enter 和原生 `insertLineBreak` 复用文字 LF，不拆块，不退出列表/代码块，无 typing batch。新增事务成员 `insertLineBreak`，宿主穷尽 switch 须适配；文字节点仍原样渲染，需 `white-space: pre-wrap` 等样式。图片块选中时不改旧文字范围，见[换段与软换行](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/input.md#换段与软换行)。
- 输入规则：支持 paragraph 开头的标题、列表、引用和代码块 Markdown 前缀。
- 文字样式：五种 boolean mark 与字号、文字颜色、背景色可应用到连续顶层 paragraph、heading、quote，以及同一列表项或同一表格单元格内的连续 paragraph，并作为一个 transaction 进入宿主 History。
- 清除格式：默认 Command 与 Toolbar 可一次移除选区中的全部 boolean mark、文字属性和链接，并支持 History 撤销/重做。
- 复制／剪切：复制模型纯文本（含只读），剪切复用 Registry 的 `deleteSelection` 并输出独立 `deleteByCut` 事务；`onCopy` / `onCut` 可取消事件并由宿主接管，写入失败和不支持的范围不删除。详见[复制与剪切](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/copy-cut.md)。
- `label`、`className` 和基础 DOM 事件属性。
- `clipboardFormat`：默认 `plain`；设为 `html` 时同时输出纯文本和支持范围内的 HTML，未支持的跨结构选区回退完整纯文本，HTML 写入失败不提交剪切删除。
- 列表复制：HTML 模式可保留同一列表同一层级跨项选区的结构、编号和任务状态，嵌套内容只复制选区内部；单项片段、默认纯文本、跨项剪切拒绝及粘贴目标能力保持原有规则。
- 表格复制：HTML 模式可保留同一行跨 cell 片段或完整连续行，文字格式和多段 cell 一起输出；单 cell、部分跨行回退、默认纯文本及跨 cell 剪切拒绝保持既有规则，不增加表格内富片段粘贴。
- 混合复制：HTML 模式可保留两端正文之间的完整列表、表格、分隔线和安全图片引用，首尾文字仍裁剪；不支持的图片或进出结构内部的范围回退纯文本，默认 plain、只读、宿主事件及跨结构剪切拒绝不变。
- 图文复制仅写出模型 ready、无凭据的 HTTP/HTTPS 引用、alt 与正安全整数尺寸；blob/loading/error 整段回退纯文本，不新增文件 MIME 或跨图片文字范围剪切。
- 图片块复制复用受控 `blockSelection`，HTML 模式下要求根聚焦、DOM 选区没有越界，输出独立图片 HTML 和空纯文本，不读取遗留文字。可编辑单图剪切复用 `deleteImage`，写入成功后输出 `deleteByCut` 并通知清除块选区；失败不删除，默认 plain 不输出图片，只读不执行模型剪切，详见[单图剪切](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/copy-cut.md#单图剪切)。
- 图片删除/剪切没有合法旧文字范围时省略事务 `beforeSelection`，读取前须判空；另提供独立 `beforeBlockSelection`，宿主记录为 History 快照第三参数并回传撤销结果后，可恢复图片高亮。Demo 已接入；重做或文字快照没有块选区时须清除旧高亮，组件不自行管理 History。
- 宿主接入 Core History 后，保留的旧状态与后续输入记录独立；已验证追加、连续 typing 合并、撤销后的新分支及再次续编。隔离发生在 History API，不代表组件回调或 `ref.getDocument()` 都返回深拷贝，详见[状态引用与隔离](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/history.md#状态引用与隔离)。
- DOM 元素端点、拆分 Text 和任务项 checkbox 边界共用 Core 的真实子节点/UTF-16 映射，覆盖剪贴板、输入、ref 与光标恢复；不把 DOM 改写视为模型导入，不扩大跨结构编辑范围，见[DOM 偏移规则](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/selection-sync.md#dom-偏移规则)。
- 扩展失败：工具栏异常项关闭，正常项继续可用；键盘命令 failure 不继续旧删除 fallback，图片失败不误用遗留文字范围，Enter/格式快捷键拒绝后不交浏览器直接改 DOM。剪贴板 MIME/数据不可用不提交模型事务，后续正常事件可恢复，宿主回调与 React 构造事件前的异常不在保护内，详见[读取与回调异常](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/paste.md#读取与回调异常)。

编辑区点击已支持宿主取消、图片/单元格/任务模型路径校验和最近实例归属；任务以模型 checked 为准，只读/组合期间禁用复选框。内嵌控件与嵌套实例的输入不会借用外层旧文字范围，获焦时暂缓选区回写，Demo 保留原生空格键连续勾选。完整事件、History 和焦点限制见[编辑区交互](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/editor-interactions.md)。

Toolbar 当前支持：

- `createDefaultToolbarItems`：创建 Bold、Italic、Underline、Strike、Inline Code、清除格式、Link、H2 和 Quote 默认配置。
- `FixedToolbar`：根据 document/selection 展示 active 和 disabled，并通过 `onCommand` 输出执行结果。
- `FloatingToolbar`：根据非折叠 selection 和宿主提供的 `anchorRect` 显示在选区附近。
- pointerdown 选区快照绑定文档/Registry/按钮命令/payload 引用，归属不一致时拒绝本次手势；同文档 selection 更新仍使用按下范围，快照在执行与回调前消费。
- 可选 `disabled` 统一禁用低层/固定/悬浮工具栏，Demo 在组合输入期间接入；恢复后不复活旧手势。`Toolbar.onCommandCancel` 通知 pointercancel、宿主已取消事件和有效键盘导航/激活/Tab 离开，固定/悬浮工具栏已处理清理。
- 单 Tab 入口记忆实际上次焦点，左右键跳过禁用/分隔项并回绕，Home/End 定位首尾，RTL 读取实时 direction。Enter/Space 只经原生 click 执行一次，导航不发事务；改键、IME、配置更新、SSR 与自定义主题限制见[键盘导航](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/toolbar.md#键盘导航)。
- 每次重渲染刷新可变 Registry 的命令状态，但不自动订阅注册变更。`ToolbarCommandEvent.selection` 是命令执行前快照，操作后位置读取 `result.selection`；范围引用与宿主接入限制见下方工具栏文档。
- 固定/悬浮组件只提供结构 class，产品主题、History 应用和链接菜单由宿主负责。

斜杠菜单当前支持：

- `defineSlashCommandItems`：校验并复制自定义 Slash Command 配置。
- `createDefaultSlashCommandItems`：创建正文、标题、引用、代码块、列表和分割线默认目录。
- `filterSlashCommandItems`：按 ID、标签和关键词进行前缀过滤。
- `findSlashMenuTrigger`：识别 paragraph 折叠光标前的 `/query` 并返回待清理 Range。
- `SlashMenu` / `FloatingSlashMenu`：渲染可访问菜单并定位到浏览器光标附近。
- `getSlashMenuKeyboardAction` / `moveSlashMenuSelection`：处理 Escape、上下键循环和 Enter 选择。
- `executeSlashCommand`：先复核当前 paragraph 的精确触发文字/范围，再清理和执行目标命令并合并 Transaction；过期触发不进入 Registry、不暴露清理事务，返回独立 trigger 快照。

打开与有效导航状态均隔离触发 Range，菜单内部 DOM ID 按实例生成，不应从配置 ID 拼接。键盘 helper 仅解析 key，宿主仍需排除已取消事件、修饰键和输入法候选操作；Demo 的组合期间键盘/点击保护及 Shift+Enter 软换行均已接通。执行位置以 trigger 为准，不校验文档身份或当前光标，完整限制见下方说明。

完整说明见[组件 API](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/component-api.md)、[工具栏](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/toolbar.md)和[斜杠菜单](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/slash-menu.md)。

## 构建产物

仓库维护者可在根目录构建后运行 `pnpm test:tarballs`，以声明的 peers 验证 ESM/SSR 和严格 NodeNext/Bundler 类型消费；当前使用已锁定 React 版本，不代表覆盖所有 peer 组合。范围见[发布包验收](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/development/package-artifacts.md)。

```sh
pnpm --filter @crucialy-rich/core build
pnpm --filter @crucialy-rich/react build
```

构建输出位于 `dist`，包含 ESM、source map 和 TypeScript 声明。React 包声明 `react` / `react-dom` 为 peer dependencies，并通过 `exports` 提供 `types`、`import` 和 `default` 入口。

## 许可

[MIT](./LICENSE) © QDyanbing
