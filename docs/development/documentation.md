# 文档维护

文档仍采用仓库 Markdown，以[文档中心](../README.md)为索引，没有引入 VitePress、Docusaurus 或在线编辑平台。功能契约放在 `docs/features`，验收证据放在 `docs/qa`；初始化历史和当前进展应分开记录，发布候选不等于已发布 npm 包。

## 检查命令

```sh
pnpm check:docs
node scripts/check-docs.mjs --help
node scripts/check-docs.mjs --root /path/to/fixture
```

默认根目录由脚本位置确定，不随当前终端目录改变。脚本只读，不修复或生成文档；`pnpm check` 在格式检查后执行它，CI 沿用同一入口。

## 检查范围

- 递归检查根目录中的 `.md`/`.MD`，包括 `.github` 模板；排除 `.git`、`node_modules`、`dist`、`dist-types`、`coverage`、`playwright-report` 和 `test-results`，不递归进入符号链接目录。其他自定义忽略目录不会自动沿用 `.gitignore`。
- 链接发现先由 Marked 渲染整篇 Markdown，再用 parse5 解析完整结构，检查 `a[href]` 和 `img[src]`，不逐个拆开 HTML token 丢失上下文。行内代码、代码围栏、注释、脚本字符串和惰性 template 内容不作为可导航链接或锚点；template 相邻的活动链接仍正常检查。
- 相对路径基于来源文档；以 `/` 开头的路径按选定仓库根解析，这是本地检查约定，不承诺任意网站路由一致。查询串不参与文件定位，路径及片段按 URL 规则解码；错误编码会报错。
- 在区分外部 URI、网络路径和仓库根相对路径前，按 URL 输入规则去掉首尾 ASCII C0/空格，以及任意位置的 ASCII 制表/换行。保留 Unicode 空格与编码空格代表的文件名字符，不用通用 trim 把合法文件名截短；错误仍显示原链接，不访问远端地址。
- Markdown 片段验证中文标题、行内格式/链接/图片文字、重复标题编号和显式 HTML `id`/`a[name]`。标题编号使用 `github-slugger`，保留显式 ID 的大小写；目标标题文本经 HTML 解析得到，不用链接地址替代显示文字。
- 路径与符号链接的实际目标都必须位于根目录内。符号链接不作为额外扫描源；作为链接目标时，先做实际路径边界校验，再按解码后的逻辑 URL 后缀判断是否检查 Markdown 片段：`.md` 别名指向 `.txt` 也要检查标题，反向的 `.txt` 别名不套用 Markdown 规则。这是本地检查约定，不代表 GitHub 的符号链接渲染方式。普通目录只检查存在性，不推断 README 或验证目录片段；非 Markdown 文件只检查存在性，不验证 PDF/SVG 等内部锚点。

退出码：`0` 为通过，`1` 为本地链接/锚点失效，`2` 为参数、根目录、空扫描或顶层读取错误。错误列出来源文件与原链接，同次扫描会汇总链接错误。

## 维护流程

新增文档后更新索引；修改标题后检查入站链接；历史验收保留原日期和限制，后续证据追加记录，最新全量结果更新到[全量回归](../qa/full-regression.md)。提交前执行 `pnpm check:docs`，新增检查能力需同步补临时目录中的子进程测试。

Marked、parse5、github-slugger 均声明为精确版本的根开发依赖，复用已有解析器版本，不作为文档站或新增编辑器运行时能力。

## 限制

不访问网络：外部 URL、协议相对 URL 和 URI scheme 会跳过，因此通过不代表远端链接可访问或 URL 安全。未检查 MDX、自定义渲染器、CSS/srcset/媒体引用、动态路由或插件生成内容，也不保证与 GitHub HTML 清洗后的 DOM 完全一致。路径检查用于防止误读，不是抵御并发文件修改的安全沙箱。
