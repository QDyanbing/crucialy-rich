# 发布包验收

当前仍为 `0.1.0` 发布候选。以下命令只创建、检查并清理本地归档，不创建 tag、GitHub Release 或发布 npm 包。

```sh
pnpm build
pnpm test:packages
pnpm test:tarballs
```

`pnpm check` 按上述顺序执行已有构建产物冒烟和真实 tarball 验收。单独运行 `test:tarballs` 不会自动重建，因此正式验收应先构建，不能用旧 `dist` 的成功替代最新源码构建。

## 归档检查

- 从仓库根目录执行固定版本 pnpm 的 `--dir packages/... pack`，忽略生命周期脚本，在系统临时目录生成 `.tgz`。不会安装依赖或访问 registry；依赖需事先按锁文件安装。
- core/react 各保留六个逻辑文件：`package.json`、`README.md`、`LICENSE`、`dist/index.js`、`dist/index.js.map`、`dist/index.d.ts`。不允许源码目录、环境文件、node_modules 或链接类型条目进入包。
- pnpm 8.6.11 可能同时输出 `package/./dist/index.js` 与 `package/dist/index.js`。仅当大小、UTF-8 内容一致且原始路径不重复时按同一逻辑文件处理；不同内容或重复原始路径拒绝。最多 16 个条目，单文件最多 8 MiB，总条目正文最多 32 MiB，别名也计入预算。目录条目仅允许空的 `package/`、`package/dist/`，同样禁止重复；头部的类型、路径、整数大小及单文件预算在读取正文前校验。
- 检查公开元信息、ESM/类型入口真实存在、exports 范围、core 的兼容依赖转换和 React peers。当前根 exports 条件及顺序固定为 `types`、`import`、`default`，不默许额外 development/browser/require/node 条件；增加新条件需明确更新策略与消费验证。打包后 engines 必须完整保留源约束，不能丢失或改写 Node 范围。React 包的 `workspace:^` 必须转换为 core 的 `^版本号`。
- source map 检查当前编译器的单层 v3、完整内嵌文本、规范 VLQ、索引和双向坐标边界，并执行真实归档的空映射负向对照；不要求发布源码文件，亦不证明映射语义正确，见[调试映射验收](./source-maps.md)。
- MIT 正文与仓库许可证一致，README 与源文件一致。对包根单独执行文档检查，不能依赖归档外的 `../../docs`；在线文档链接使用仓库 URL，当前指向 `master`，发布时应决定是否固定到对应 tag。

## 依赖声明边界

`dependencies`、`optionalDependencies`、`peerDependencies` 必须是 JSON 对象；字段缺省和显式空对象合法，显式 `null`、数组或字符串均拒绝，不通过 `Object.entries` 或对象展开把它们变成另一种声明。源清单和归档清单分别检查，不能因两边同样非法就通过相等比较。

外部依赖范围必须是非空字符串，且能被 semver 解析为 registry 范围；空字符串、ASCII/Unicode 纯空白不能借 semver 的通配默认值通过。显式 `*` 与合法范围两端的空白仍允许，这不是强制所有依赖精确锁定的规则。标签、alias 和本地/协议规格属于当前消费验收不支持的场景，会在解析实际依赖目录前失败。

生成外部供应清单时排除两个内部公开包，但它们之间的依赖要单独检查。React 包必须在 `dependencies` 中声明 `@crucialy-rich/core`：源码使用 `workspace:^`，归档使用 `^<Core 版本>`。即使源清单和归档同时漏写，或者同时写成同一个合法但错误的范围，也会失败。两个包不能依赖自己，Core 不能反向依赖 React 绑定，内部关系不能移入或重复出现在可选依赖、同伴依赖中。该规则不限制开发依赖。

原始复现和正反例见[依赖声明验收](../qa/dependency-declarations.md)。

## 直接导入归属

两个包最终会安装在同一个临时消费项目里。此时即使只有 Core 声明了 `marked`，React 绑定也可能碰巧找到它。因此，`pnpm test:tarballs` 在提供共享依赖前，先用仓库已有的 TypeScript 解析器读取每个归档的 JS 入口和类型入口，按引用所在包核对清单。

- 读取 import、再导出、字面量动态 import、类型导入和查询、外部模块别名及模块扩充。普通注释和示例字符串不参与检查。
- 子路径归并到包名，例如 `react/jsx-runtime` 对应 `react`。每个直接引用都必须出现在本包的 `dependencies` 或必需 `peerDependencies` 中。开发依赖、可选依赖、可选同伴、其他包的声明不能单独满足这一要求。
- 每个入口报告去重后的直接包名。发现漏声明时，先看错误中的包名、入口和原始引用，再调整对应清单或移除引用，重新构建和验收。

这是当前单文件 ESM 与单文件声明的约定：只接受支持的包名及普通子路径。相对路径、URL、内置模块、计算生成的动态导入、直接 CommonJS `require()` 和额外的三斜线 path/types 引用需要先调整验收策略。这里不检查任意动态加载、所有传递依赖、每个子路径的可解析性或未使用依赖，也不代替真实消费和类型检查。

## React 同伴契约

公开 React 包必须把 `react`、`react-dom` 声明为必需同伴，范围为非空 registry semver，且经 semver 规范化后相同。这里比较规范化范围，不自动证明任意不同表达式的集合等价；标签、本地路径、缺少 peer 或将运行时 peer 标成 optional 均拒绝。

`peerDependenciesMeta` 只能引用实际声明的 peer，条目是对象，仅支持 boolean 类型的 `optional`。缺省和空对象表示没有额外元数据；显式 `optional: false` 必须在打包后保留，不能新增、丢失或改写。其他包的可选 peer 不因此自动变成必需，当前必需规则专用于 React 包的两个运行时同伴。

安装示例由候选声明约束，使用如 `'react@>=18 <20' 'react-dom@>=18 <20'` 的完整带引号参数，不使用无限定的 `react react-dom`。更新 peer 范围但不更新草稿/包 README 时，即使包版本没变，候选检查也会失败。

临时消费项目会读取实际供应的 React/React DOM 清单，先分别验证本包声明，再验证 React 满足该 React DOM 的 `peerDependencies.react`；仅仅各自落在 `>=18 <20` 内不代表配对兼容。检查通过后输出实际版本，再执行原有 ESM/SSR 和声明消费。

当前真实消费仍只运行锁文件内的 `18.3.1` 配对。单测中的 18/19 元数据夹具只验证规则，不等于运行时矩阵认证；不自动安装或求解兼容配对，也不验证整个依赖图的所有传递 peer。

反例与实际消费结果见[同伴契约验收](../qa/react-peers.md)。

## 消费验证

打包前检查两个公开包与根候选的版本、Node 范围和协议一致。将归档的已验证文件还原到临时项目的 `node_modules/@crucialy-rich/...`，这两个目录不是工作区源码符号链接，运行时还检查解析出的公开入口位于消费项目内。

外部依赖只从打包后 manifests 的 `dependencies`、`optionalDependencies` 和 `peerDependencies` 生成，不注入 devDependencies。每个依赖从声明它的源包安装目录获取，校验真实包名和版本是否满足声明；范围判断采用精确版本的根开发依赖 semver。内部 core/react 使用归档文件，不回退到工作区源码。React 类型包是类型夹具的显式开发输入，与运行时依赖名单分开维护。

当前提供全部已声明可选依赖，不测试可选依赖缺失或平台差异场景。多个公开包要求同名依赖时，保留每个范围校验，并要求本次单版本消费场景选中的实际版本一致；不做嵌套依赖安装或自动求解。仅支持 registry semver 范围，npm alias、git 和本地路径规格不属于该验收场景。

通过独立 Node 进程验证 ESM 导入、SSR 中文内容和私有 source 子路径拒绝。额外检查消费者不能导入 tar、typescript 等未声明开发工具。每次只移走临时消费目录中的一个依赖：分别检查 Core 缺少 parse5 或 marked、React 绑定缺少 Core 或 react 的情况。新进程必须报告 `ERR_MODULE_NOT_FOUND`，并指向预期的缺失包和导入入口；每轮在 `finally` 中还原临时目录或链接，全部还原后重新验证正常消费。

TypeScript 分别用 NodeNext、Bundler 解析模式、严格类型和 `skipLibCheck: false` 验证真实发布声明。两种模式共享 JSX/ref/onChange 夹具，不继承仓库 paths alias，并保留错误赋值断言，避免声明悄悄退化为 any。Bundler 解析通过不等于已经运行所有打包器。

这不是离线 `pnpm install` 或 registry 全新安装证明：外部依赖通过符号链接复用锁文件中的版本，没有测试任意 React 18/19 组合或所有构建工具。原有 `test:packages` 功能冒烟继续保留。

## 失败诊断

子命令错误标明打包、包内文档、正常消费、缺依赖反例、恢复消费或具体类型配置，保留 stdout/stderr 文本和退出码、缺命令或超时原因。类型错误不会隐藏在 Buffer 字节转储中；整个步骤仍失败，不因为诊断包装而重试或跳过。归档结构/元信息断言仍保留原始错误。

## 清理与限制

正常成功或抛错后通过 `finally` 清理临时目录，仓库根不保留 tarball；进程被强杀或系统崩溃时不保证清理。tar 解析采用精确版本的根开发依赖，仅用于本仓库生成的归档，不作为任意不可信归档的安全扫描器。修改发布文件策略、入口或依赖时同步更新测试、验收说明和消费夹具。
