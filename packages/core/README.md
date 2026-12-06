# @crucialy-rich/core

自研富文本编辑内核，不依赖 ProseMirror、Tiptap、Lexical、Slate 作为运行时内核。

> 当前已完成第 1–24 周能力闭环，提供文本、void、list、image 和可编辑 table 文档模型，以及语义渲染、文字样式、链接、清除格式、模型选区、Operation、Transaction、Command、History、Clipboard parser、输入法状态、编辑快捷键和 Markdown 输入规则。

## 安装

```sh
pnpm add @crucialy-rich/core@^0.1.0
```

要求 Node.js `>=22.14.0 <23`。

## 使用

```ts
import {
  createDocument,
  createHeading,
  addTextMark,
  applyTransaction,
  BOLD_COMMAND_NAME,
  createParagraph,
  createBackspaceInputTransaction,
  createDeleteInputTransaction,
  createDeleteTextOperation,
  createEnterInputTransaction,
  createDefaultCommandRegistry,
  createHistorySnapshot,
  createHistoryState,
  createInsertTextInputTransaction,
  createMergeBlockOperation,
  createSetBlockTypeOperation,
  createTransaction,
  createTransactionAcceptanceReport,
  createText,
  createInsertTextOperation,
  createSplitBlockOperation,
  createToggleMarkOperation,
  executeCommand,
  getCommandNameFromShortcut,
  getTextMarkAttribute,
  getTextInRange,
  ITALIC_COMMAND_NAME,
  normalizeTextMarks,
  normalizeDocument,
  queryCommandState,
  recordHistory,
  setTextMarkAttribute,
  setTextMark,
  STRIKE_COMMAND_NAME,
  undoHistory,
  UNDERLINE_COMMAND_NAME,
  toggleTextMark,
  validateDocument,
} from "@crucialy-rich/core";

const document = createDocument([
  createParagraph([createText("你好，crucialy-rich。", { bold: true })]),
]);
const headingOperation = createSetBlockTypeOperation([0], {
  level: 2,
  type: "heading",
});
const marks = toggleTextMark(
  addTextMark(normalizeTextMarks({ bold: true }), "italic"),
  "bold",
);
const activeMarks = setTextMark(marks, "bold", true);
const styledMarks = setTextMarkAttribute(activeMarks, "fontSize", 18);
const fontSize = getTextMarkAttribute(styledMarks, "fontSize");

const validation = validateDocument(document);
const normalized = normalizeDocument(document);
const selectedText = getTextInRange(normalized, {
  anchor: { path: [0, 0], offset: 0 },
  focus: { path: [0, 0], offset: 5 },
});
const operation = createInsertTextOperation({ path: [0, 0], offset: 2 }, "，");
const deleteOperation = createDeleteTextOperation({
  anchor: { path: [0, 0], offset: 0 },
  focus: { path: [0, 0], offset: 2 },
});
const splitOperation = createSplitBlockOperation({ path: [0, 0], offset: 2 });
const mergeOperation = createMergeBlockOperation({ path: [1, 0], offset: 0 });
const boldOperation = createToggleMarkOperation(
  {
    anchor: { path: [0, 0], offset: 0 },
    focus: { path: [0, 0], offset: 5 },
  },
  "bold",
);
const transaction = createTransaction([
  operation,
  deleteOperation,
  boldOperation,
  headingOperation,
  splitOperation,
  mergeOperation,
]);
const nextDocument = applyTransaction(normalized, transaction);
const report = createTransactionAcceptanceReport(normalized, transaction);
const inputTransaction = createInsertTextInputTransaction({
  data: "新",
  selection: {
    anchor: { path: [0, 0], offset: 0 },
    focus: { path: [0, 0], offset: 0 },
  },
});
const backspaceTransaction = createBackspaceInputTransaction({
  document: normalized,
  selection: {
    anchor: { path: [0, 0], offset: 1 },
    focus: { path: [0, 0], offset: 1 },
  },
});
const deleteInputTransaction = createDeleteInputTransaction({
  document: normalized,
  selection: {
    anchor: { path: [0, 0], offset: 1 },
    focus: { path: [0, 0], offset: 1 },
  },
});
const enterTransaction = createEnterInputTransaction({
  document: normalized,
  selection: {
    anchor: { path: [0, 0], offset: 1 },
    focus: { path: [0, 0], offset: 1 },
  },
});
const commandRegistry = createDefaultCommandRegistry();
const commandState = queryCommandState(commandRegistry, "insertText", {
  context: {
    document: normalized,
    selection: {
      anchor: { path: [0, 0], offset: 0 },
      focus: { path: [0, 0], offset: 0 },
    },
  },
  payload: {
    text: "新",
  },
});
const boldResult = executeCommand(commandRegistry, BOLD_COMMAND_NAME, {
  context: {
    document: normalized,
    selection: {
      anchor: { path: [0, 0], offset: 0 },
      focus: { path: [0, 0], offset: 5 },
    },
  },
});
const italicResult = executeCommand(commandRegistry, ITALIC_COMMAND_NAME, {
  context: {
    document: normalized,
    selection: {
      anchor: { path: [0, 0], offset: 0 },
      focus: { path: [0, 0], offset: 5 },
    },
  },
});
const underlineResult = executeCommand(commandRegistry, UNDERLINE_COMMAND_NAME, {
  context: {
    document: normalized,
    selection: {
      anchor: { path: [0, 0], offset: 0 },
      focus: { path: [0, 0], offset: 5 },
    },
  },
});
const strikeResult = executeCommand(commandRegistry, STRIKE_COMMAND_NAME, {
  context: {
    document: normalized,
    selection: {
      anchor: { path: [0, 0], offset: 0 },
      focus: { path: [0, 0], offset: 5 },
    },
  },
});
const history = recordHistory({
  after: createHistorySnapshot(nextDocument),
  batch: "typing",
  before: createHistorySnapshot(normalized),
  history: createHistoryState(),
  transaction,
});
const undoChange = undoHistory(history);
const shortcutCommandName = getCommandNameFromShortcut({
  ctrlKey: true,
  key: "b",
});
```

## 当前 API 范围

- 文档模型：`DocumentNode`、文本/void/list block、`ListItemNode`、`TextNode`、marks 及对应类型常量。
- 创建和判断：`createDocument`、`createParagraph`、`createHeading`、`createQuote`、`createCodeBlock`、`createDivider`、`createText` 及对应 text/block/void 类型守卫。
- 文字标记：`normalizeTextMarks`、`hasTextMark`、`addTextMark`、`removeTextMark`、`setTextMark`、`toggleTextMark`、`isValidTextMarkAttributeValue`、`isValidFontSize`、`sanitizeHexColor`、`MIN_FONT_SIZE`、`MAX_FONT_SIZE`、`getTextMarkAttribute`、`setTextMarkAttribute`、`removeTextMarkAttribute`、`areTextMarksEqual`、`mergeAdjacentTextNodes`。
- 链接标记：`LinkMarkAttributes`、`LinkTarget`、`LinkRelToken`、`LINK_PROTOCOLS`、`LINK_TARGETS`、`LINK_REL_TOKENS`、`sanitizeLinkHref`、`normalizeLinkTarget`、`normalizeLinkRel`、`normalizeLinkMark`、`isValidLinkMark`、`areLinkMarksEqual`、`getLinkMark`、`setLinkMark`、`removeLinkMark`。
- 链接功能命名空间：`link` 集中提供 Link Mark、安全处理、`set_link` operation 和链接 command；原有平铺导出保持可用。
- 校验和修复：`validateDocument`、`normalizeDocument`。
- 选区：`Path`、`Point`、`RangeSelection`、`cloneRangeSelection`、`getNodeAtPath`、`isValidPoint`、`normalizeRange`、`getBlockTextOffset`、`getPointAtBlockTextOffset`、`getTextInRange`、`splitTextByRange`、`getSelectedBlockIndexes`、`doSelectedBlocksMatch`；旧 `ParagraphTextOffset` 名称保留为兼容别名。
- 基础渲染：`renderDocument`、`renderNodeToHtml`、`MODEL_PATH_ATTRIBUTE`、`encodeModelPath`、`decodeModelPath`。
- DOM 映射：`domPointToModelPoint`、`modelPointToDomPoint`、`findElementByModelPath`、`findClosestModelPathElement`。
- 选区同步：`domSelectionToModelSelection`、`createDomRangeFromModelSelection`、`applyModelSelectionToDom`。
- Operation：文本、Mark、链接和 Block Type operation；Mark、链接和清除格式支持顶层文本块、列表项与表格单元格段落内的同容器范围；另包含同容器 `delete_text`、跨顶层文本块 `delete_range`、`split_block`、`merge_block`、通用 `insert_block` 与 `remove_block`。
- Transaction：`createTransaction`、`applyOperation`、`applyTransaction`、`summarizeOperation`、`summarizeTransaction`、`createTransactionAcceptanceReport`。
- 输入：基础文本输入与删除 helper、Composition 状态机、`getEditorShortcutAction`、`findMarkdownInputRule` 和 `createMarkdownInputRuleResult`。
- Composition 活跃更新会独立复制起始/当前 Range，包括沿用旧当前选区的情况，后续候选和外部快照不共享 path；空闲 update 仍返回原对象。Core helper 不追踪文档身份，React 失效规则见[中文输入法](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/ime.md)。
- 当前输入与 command 管线覆盖普通文本插入、同容器跨 text 与连续顶层文本块选区编辑、非折叠 Enter、段中删除、文本块合并/分裂、CodeBlock 换行/退出、相邻 void block 删除和输入后 selection 落点。
- Command：默认注册表、状态查询、带 payload 的快捷键映射、跨连续顶层文本块、列表项及同一表格单元格连续段落的文字样式与链接、Heading、Quote、CodeBlock、Divider、BulletList、OrderedList、文本与 block command。
- Clipboard：Markdown、HTML、纯文本解析优先级与 `paste` command；HTML 白名单覆盖标题、引用、代码块、行内代码、分隔线、三层普通/任务列表、marks、安全链接、图片和顶层表格，`b/i/u/s/strike/del/code` 与安全 `font-weight` / `font-style` / `text-decoration` 会映射到已有 boolean mark，安全 `font-size` / `color` / `background-color` 会映射到文字属性，`ol[start]` 保留安全整数编号，链接保留规范化后的 target/rel，任务项保留 checked，图片复用 URL 安全规则，表格行会规范为矩形结构；Markdown 行内代码和水平分隔线复用同一映射。
- History：`createHistorySnapshot`、`cloneHistorySnapshot`、`createHistoryEntry`、`cloneHistoryEntry`、`createHistoryState`、`clearHistory`、`recordHistory`、`canMergeHistoryEntries`、`mergeHistoryEntries`、`canUndo`、`canRedo`、`getUndoEntry`、`getRedoEntry`、`undoHistory`、`redoHistory`、`getHistoryShortcutAction`、`undoCommand`、`redoCommand`。
- 剪贴板写出：`getClipboardText(document, selection)` 读取纯文本，不依赖 DOM；非法、折叠或文字为空的范围返回 `undefined`。块换行、表格制表符与剪切接入边界见[复制与剪切](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/copy-cut.md)。
- 可选 HTML：`getClipboardHtml(document, selection)` 导出安全文字格式及文本块；单列表项/cell 内容按段落降级，同层跨列表项保留列表、编号和选区内子列表，不输出内部 DOM 属性。不支持完整范围或列表编号非法时返回 `undefined`，由宿主选择纯文本回退。
- 表格 HTML：同一行跨 cell 片段或完整连续行保留表格、多段 cell 和安全文字格式；单 cell 仍输出 paragraph，部分跨行/跨表及非法源表格回退纯文本。不引入矩形选择或跨 cell 剪切，详见[表格片段](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/copy-cut.md#表格片段)。
- 混合 HTML：两端位于顶层文本块时，保留中间完整列表、表格、Divider 和安全图片引用，按原顺序输出并裁剪首尾文字；不支持的图片、非法源块或结构内部与正文混选则回退完整纯文本，详见[顶层混合片段](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/copy-cut.md#顶层混合片段)。
- 图片引用仅接受 ready、无凭据的 HTTP/HTTPS，保留 alt 和正安全整数宽高，不复制文件字节、blob 或内部属性，不验证资源可达性；不扩大跨图片文字剪切或受限粘贴目标。React 的单图剪切复用既有 `deleteImage`，Core 未新增命令，详见[单图剪切](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/copy-cut.md#单图剪切)。
- `getClipboardHtml` 同时接受 `RangeSelection | BlockSelection`，后者仅支持单张安全顶层图片，不包含邻块或其他类型，非法选区返回 `undefined`。`getClipboardText` 仍只接受文字范围，见[图片块选区](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/copy-cut.md#图片块选区)。
- History 块选区：`createHistorySnapshot(document, selection?, blockSelection?)` 可独立克隆块路径，`undoHistory` / `redoHistory` 及其 Command 结果透传可选 `blockSelection`。两种自动合并策略遇到任一前后快照含块选区均保留独立记录；旧调用不变，宿主须应用/清除选区并校验路径，见[块选区恢复](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/history.md#块选区恢复)。
- History 引用隔离：状态创建与记录的空事务/追加/合并路径逐条复制保留的 entry，修复旧状态污染新分支的问题。栈顶查询保持当前 entry 引用语义，需要独立副本时使用 `cloneHistoryEntry`；类型签名和合并策略不变，成本与边界见[状态引用与隔离](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/history.md#状态引用与隔离)。
- DOM 映射：元素 offset 按真实子节点边界换算，Text 使用局部 UTF-16 偏移，拆分叶子累计前缀并支持反向恢复；任务 checkbox、块外层排版空白与注释不占文字索引。不映射 void、根/表格结构端点或任意嵌套包装，不夹取越界位置，详见[DOM 偏移规则](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/selection-sync.md#dom-偏移规则)。
- 同步异常：Command 入口隔离 Registry/guard/execute/state 回调异常，返回 failure、false 或异常禁用状态；`parseClipboardData` 固定一次 MIME 快照，源读取/parser/直接过滤回调异常中止，正常拒绝仍可降级。仅覆盖同步调用，不回滚插件副作用、不吞异步错误，详见[扩展异常边界](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/command.md#扩展异常边界)。
- 折叠删除：Backspace/Delete helper 用 `Intl.Segmenter` 识别完整字素，可跨同一文本容器内的 marks 叶子，返回既有 `delete_text` 与 UTF-16 选区；非法光标不进入结构删除。无新公共 API、polyfill 或 Unicode 规范化，显式范围操作不扩张，见[字素删除](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/features/input.md#字素删除与-utf-16)。

## 构建产物

仓库维护者可在根目录构建后运行 `pnpm test:tarballs`，验证归档及隔离消费，包括缺依赖反例、NodeNext/Bundler 类型检查；这不是发布命令。范围见[发布包验收](https://github.com/QDyanbing/crucialy-rich/blob/master/docs/development/package-artifacts.md)。

```sh
pnpm --filter @crucialy-rich/core build
```

构建输出位于 `dist`，包含 ESM `index.js`、`index.js.map` 和 `index.d.ts`。包通过 `exports` 同时声明 `types`、`import` 和 `default` 入口，并标记 `sideEffects: false`。

## 许可

[MIT](./LICENSE) © QDyanbing
