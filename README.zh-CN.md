<div align="center">

# nsh-solid-glass

**Solid Glass（shadcn/ui 主题）以原生 NSH 组件库的形式完整重建。**

一个端到端的现场验证：CSS 玻璃主题能否离开浏览器引擎？
**能。** 一套主题、**30 个模块中的 244 个公开组件**、**3 种原生窗口外壳**、**22 个实时页面**、**113 个交互式 Preview 条目** —— 由原生 AppKit / Win32 / GTK / UIKit / Android 视图与 WebAssembly 渲染。无 webview，无截图。

[在线演示](https://nsh-solid-glass.jixoai.com/) · [下载](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [集成契约](INTEGRATION.md) · [主题 JSON](theme/solid-glass.json) · [许可证](LICENSE)

**语言**  
[English](README.md) · 简体中文 · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**运行时** NSH 0.10.1 (`b799cb0`) · **版本** sg-v1.8.1 · **许可证** MIT

</div>

## 截图

| Components Preview — 浅色 | Components Preview — 深色 |
| --- | --- |
| ![Components Preview 浅色](docs/screenshots/preview-light.png) | ![Components Preview 深色](docs/screenshots/preview-dark.png) |
| **NativeShell — 浅色** | **UnifiedShell — 深色** |
| ![NativeShell 浅色](docs/screenshots/native-shell-light.png) | ![UnifiedShell 深色](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — 浅色** | **Forms — 浅色** |
| ![AI Elements 浅色](docs/screenshots/ai-light.png) | ![Forms 浅色](docs/screenshots/forms-light.png) |
| **Effects — 深色** | **Progressive Blur — 深色** |
| ![Effects 深色](docs/screenshots/effects-dark.png) | ![Progressive Blur 深色](docs/screenshots/progressive-blur-dark.png) |

每张图都来自本仓库的实时构建，页面上没有任何静态假控件。

## 速览

| | |
| --- | --- |
| **公开层** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`；唯一入口 `src/sg/index.ts` |
| **组件库** | 30 个模块、244 个公开组件；每个导出都被实时 Preview 目录、`INTEGRATION.md` 与测试覆盖 |
| **在线演示** | 22 个页面；首页 **Components Preview** 提供 113 个目录条目、变体/状态选择器、浅/深色与中英双语 |
| **窗口外壳** | `AppShell`（Glass Shell / Floating Canvas）、`NativeShell`、`UnifiedShell` |
| **平台** | macOS、Windows、Linux/GTK、iOS、Android、Web；GPUI 与 TUI 为文档化嵌入目标 |
| **验证** | 44 个测试文件、315 个测试；`nsh check`、`nsh build`、CI 与量化门禁 |
| **运行时与版本** | nsh 0.10.1 (`b799cb0`)，版本 `sg-v1.8.1` |

## 为什么存在

Solid Glass 是一套 shadcn/ui 主题，其外观来自四条规则：

1. **完成度在边缘** —— 边缘高光、内侧细线、外边线、接触阴影与暗部；不在表面铺渐变。
2. **厚重而非轻盈** —— 中性灰；模糊柔化背后内容而不增强其颜色。
3. **深度即厚度** —— panel < card < popover；越厚越不透明。
4. **同一状态** —— hover、选中与保持展开共用同一小块清玻璃。

NSH 使用类 CSS 的原生样式模型。所有关键能力都已存在：带 `oklch()`、alpha、`color-mix()` 的 token JSON 解析；多层含 inset 的 `boxShadow`；带遮罩渐进模糊的 `backdropFilter`；`maskImage`、渐变、滤镜、变换与过渡；以及 `borderCurve: "continuous"` 连续圆角。

需要重建的是**无头组件层**：`nsh/base` 负责行为并暴露部件，而颜色、圆角、表面与状态样式由应用负责。本仓库就是这层，并作为带版本的公开层供其他 NSH 应用以 vendor 方式接入。

两条诚实的边界：

- **平台回退。** Linux/GTK 与 GPUI 不绘制背景模糊，GPUI 还会丢弃 `maskImage`；渐进模糊栈在这些平台使用显式不透明 tint（`mode: "fallback"`）。Android 12+ 使用系统材质并近似模糊半径。
- **Electron 外壳 API**（托盘、自动更新、IPC）是另一条线，不属于此样式演示。

## 里面有什么

- **材质系统** —— `theme/solid-glass.json` 转录自上游 `deeplethe/solid-glass`（提交见 `theme/solid-glass.lock.json`）；`src/sg/materials.ts` 提供全部表面配方（`panel`、`popover`、`control`、`field`、`primary`、`ink`、`well`、`knob`、`selected`、`hovered`、`pressed`、`badge`、`toneInk`…）与 `corners(radius)`。
- **动效系统** —— `src/sg/motion.ts` 共享 `MOTION` 时间/曲线、`motion()`、`concentric(outer, inset)`、`popupMotion()` 与 `blurReveal()`。页面切换采用 nsh 0.10 共享元素过渡与 14pt / 14px / 280ms 玻璃 BlurIn/BlurOut。
- **完整 Solid Glass 组件库** —— 操作、展示、表单、导航、浮层、数据集合、工具栏、菜单与布局：
  - **操作与展示：** `Button`、`IconButton`、`Link`、`Toggle`、`ToggleGroup`、`Badge`、`Card`、`Avatar`/`AvatarGroup`、`Skeleton`、`Spinner`、`Alert`、`Empty`、`Table`、`Kbd`、`Separator`。
  - **表单：** `Input`、`Textarea`、`Label`、`FormField`、`Select`、`Combobox`、`Calendar`、`DatePicker`、`TimeField`、`ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`、`EmojiPicker`，以及归一化 `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress`。
  - **导航与浮层：** `Tabs`、`Segmented`、`PanelTabs`、`Accordion`、`Collapsible`、`Breadcrumb`、`Pagination`、`ScrollArea`、`ResizablePanelGroup`、`Carousel` 家族、`Toolbar` 家族、`MenuBar`/`MenuButton`/`Submenu`、`AspectRatio`、`Drawer`、`Popover`、`Dialog`/`ConfirmDialog`、`DropdownMenu`、`ContextMenu`、`Sheet`、`HoverCard`、`Tooltip`、`Command`、`Toast`。
  - **数据集合：** `DataTable`、`Tree`、`Scrollbar`、`TileGrid` —— 在运行时支持处虚拟化、以 token 着色、键盘与选择行为保持完整。
  - **AI Elements：** `Bubble`、`Message`、`MessageScroller`、`Attachment`、`InputGroup`、`CodeBlock`、`Trace`、`Marker`、`Reasoning`、`Tool`、`ChainOfThought`、`Plan`、`Task`、`Queue`、`Sources`、`InlineCitation`、`Context`、`Confirmation`、`ModelSelector`、`Checkpoint`、`Suggestion`、`StackTrace`、`Subagent`、`Terminal`、`TestResults`、`FileTree`、`PromptInput`、`Chat`，以及 `solid-ai.tsx` 中回溯自上游 Solid Glass 的 agent 表面（`Composer`、`StepGroup`、`DiffView`、`AskCard`、`ContextRing`、`StatusGlyph`、`TurnStatus`、`TaskNotice`、`Tag`、`AgentPanel`、`Questionnaire`）。
  - **Effects：** `Aurora`、`Particles`、`BorderBeam`、`CountUp`、`BlurText`、`SpotlightCard` —— 原生 Canvas/Shader/动效实现。
  - **动效件：** `NumberFlow`、`BlurReveal`、`FluidHighlight`、`MorphSwitch`。
  - **Liquid Glass 控件：** `LiquidButton`/`LiquidMenu` 在 nsh 提供 `glassEffect` 的平台（iOS 26+/macOS 27+/Android API 33+）使用原生材质，其余平台回退到 Solid Glass 控件。
- **三种窗口外壳**（同一导航契约）—— 见下方。
- **双语演示界面** —— 所有可见文案位于 `locales/*.en.yml` / `*.zh-CN.yml`，通过 `nsh/i18n` 切换；两种外壳都内置 `LanguageSwitcher`。（`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` 选择启动语言。）
- **图标** —— 仅 Lucide，由固定版本 `lucide-static@1.61.0` 生成到 `src/sg/lucide.ts`；应用图标由 `GlassMark` 通过内联 SVG data URI 绘制，使 app 根目录之外的 submodule 也能正常构建。

## 公开层 / 集成

公开层是 `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`；唯一入口是 `src/sg/index.ts`。`src/pages/**`、`src/shell/**`、`src/preview/**` 与 `App.tsx` 仅属于演示画廊。

作为 git submodule 固定在 tag，并通过一个薄本地 barrel 引入：

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

完整契约（布局选择、主题/品牌覆盖、组件清单、平台/TUI 说明、版本固定与迁移说明）见 [INTEGRATION.md](INTEGRATION.md)。

### 三种布局，一个导航契约

- **`AppShell`** —— Glass Shell / Floating Canvas：全宽 `TitleBar`、可折叠为图标或抽屉的 rail、带渐进遮罩的状态 dock，以及可选的浮动画布卡片（`floatingCanvas`、`floatingPanels`、`contentMode="fullBleed"`、`topBar`）。
- **`NativeShell`** —— Native Vibrancy：统一 vibrancy chrome、侧栏顶部红绿灯、192pt 分组侧栏及计数、可折叠侧栏、胶囊工具栏动作、Windows 水平导航条、手机底栏与 More 面板。
- **`UnifiedShell`** —— Unified Toolbar：无顶栏；全高侧栏（展开或完全卸载，没有紧凑 rail）与主内容并列，原生窗口控件浮在拥有窗口边的那一侧。

在两种左侧栏布局中，侧栏/rail 在 macOS/Windows/iOS 上使用平台自身材质，web/Linux/Android/终端使用 token tint + blur 回退。导航 `Scroll` 从侧栏顶边开始，品牌/搜索头作为浮层覆盖其上，内容顶部留白，顶部 `sidebarBlur` 遮罩覆盖头部高度（遵循 Apple scroll-edge 实践）。`sidebarBlur="auto"` 仅在导航溢出时挂载三层遮罩；`"always"` / `"off"` 为显式模式。

### 连续圆角与动效

- **处处连续圆角。** 每个带圆角的视图都在自身样式中携带 `borderCurve: "continuous"`（`...corners(r)`，来自 `src/sg/materials.ts`），或每个 `rounded` 类附带 `corner-squircle`。嵌套圆角通过 `concentric(outer, inset)` 保持同心。`scripts/check-corners.mjs` 强制检查。
- **同一套动效词汇。** 时长与曲线来自 `MOTION`；原始 transition 字面量仅限 `motion.ts` 与 `page-transition.tsx`；弹层成对使用原生进入/退出样式；页面切换走 `PageStack` 共享边界与成对 BlurIn/BlurOut。`scripts/check-motion.mjs` 强制检查。

## 平台支持

目标平台为**所有 NSH 平台**：macOS、Windows、Linux/GTK、iOS、Android 与 Web。GPUI 与 TUI 为文档化嵌入目标，不是应用打包目标。材质保持一致，每个后端绘制其能力并如实说明。逐平台细节见 [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md)。

| 平台 | 背景模糊 / 材质 | 圆角 | 窗口 chrome 与安全区 | 状态 |
| --- | --- | --- | --- | --- |
| **macOS 14+** | 精确半径的遮罩 `backdropFilter`；`macos={{ backdrop }}` 系统材质；`glassEffect` Liquid Glass | 原生连续 | 隐藏标题栏 + 原生 `TitleBar`；`titleBar()` 报告红绿灯空间 | **本机实测** |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image`；最接近源 CSS | Chromium 支持 `corner-shape` 处为连续圆角 | 无窗口 chrome；应用顶栏 + 容器宽度；`titleBar()` 返回 0 | **本机实测** |
| **Windows 10 1809+ / 11** | 含 backdrop 的 CSS 滤镜；`windows={{ backdrop }}` 需要透明窗口（`nsh.json` 已设）；同半径圆形圆角 | 圆形 | 隐藏标题栏 + 原生 `TitleBar`；标题按钮在右；安全区 0 | 仅文档 |
| **Linux GTK 4.14+** | **无 backdrop 模糊**；绘制 `maskImage` 与连续圆角；使用不透明回退渐变 | 原生连续 | 隐藏标题栏；GTK 装饰布局放置按钮 | 仅文档 |
| **iOS 15+** | 精确半径遮罩模糊；`ios={{ backdropMaterial }}` 系统材质；iOS 26+ Liquid Glass | 原生连续 | 无窗口 chrome；应用顶栏 + `safeAreaInsets().top`；刘海/底部安全区 | 仅文档 |
| **Android 12+** | API 31 起系统材质，模糊半径近似；连续圆角 | 原生连续 | 应用顶栏 + 系统栏/挖孔安全区 | 仅文档 |
| **GPUI 嵌入** | **无**；丢弃 `maskImage` 与连续圆角 | 圆形 | 宿主拥有窗口、chrome 与菜单 | 嵌入目标 |
| **TUI** | 无；仅单元格 | 不绘制 | 无窗口 chrome；不透明回退 tint | 嵌入目标 |

“本机实测”表示在此主机上运行过截图与命令：**macOS 与 Web**。Windows、Linux、iOS、Android 依据已安装的 0.10.1 类型与文档，不宣称已验证。

## 本地运行

需要 NSH CLI（`nsh` 0.10.1 或更新）以及用于原生 macOS 构建的 Xcode。

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # 静态站点: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc 签名: .nsh/out/NSH Solid Glass.app
```

Web 包是自包含静态站点（`index.html` 加内容哈希文件与 `assets/`）。macOS 包为 ad-hoc 签名、未公证；若 Gatekeeper 拒绝首次启动，右键 → **打开**，或：

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Windows/Linux 包需在对应主机构建（`nsh package --target windows` / `--target linux`）；此 macOS 主机无法交叉构建。

**仅演示用启动开关**（非公开 API）：
`NSH_SG_PAGE`、`NSH_SG_APPEARANCE`、`NSH_SG_SHELL=native|unified`、`NSH_SG_RAIL=compact`、`NSH_SG_MOBILE=1`、`NSH_SG_LOCALE=en|zh-CN`；
Web 等价参数：`?page=`、`?appearance=`、`?shell=native|unified`、`?rail=compact`、`?mobile=1`、`?lang=en|zh-CN`；Preview 深链：`?entry=Button&variant=primary&state=default&theme=dark`。

## 验证与质量门禁

以下命令在本地与 GitHub Actions 每次 push/PR 运行：

```sh
nsh check
nsh test                 # 44 个文件、315 个测试
nsh build
node scripts/check-neutrality.mjs
node scripts/lint-solid-glass.mjs --root . --self-test
node scripts/check-corners.mjs
node scripts/check-icon.mjs --self-test
node scripts/gen-icon-data.mjs --check
node scripts/gen-lucide.mjs --check
node scripts/check-motion.mjs
node scripts/check-i18n.mjs
node scripts/check-version.mjs --self-test
node scripts/check-kit-contracts.mjs --self-test
node scripts/check-kit-coverage.mjs --self-test
node scripts/check-ai-parity.mjs --self-test
node scripts/check-contrast.mjs --self-test
node scripts/check-upstream-pin.mjs --check
```

门禁简述：

- **中立性** —— 不包含前产品/私有 kit 标识符。
- **圆角** —— 每个圆角连续、嵌套同心、`corners(...)` 内禁止手写算术。
- **图标** —— 1024 RGBA 应用图标与 macOS 824/1024 内缩；内联品牌 SVG 与 `assets/icon.svg` 字节一致；`src/sg/**` 不导入文件资源；Lucide 表与 1.61.0 一致。
- **动效** —— `motion.ts`/`page-transition.tsx` 之外禁止原始 transition 字面量；两种布局均接线 `PageStack`。
- **i18n** —— 中英键与占位符一致；页面/预览/外壳无裸可见文案。
- **组件覆盖** —— 每个公开导出都出现在 Preview 目录、`INTEGRATION.md` 与至少一个测试中。
- **AI 一致性** —— 上游 Solid Glass AI 的圆角、内边距、间距、字号与导出固定为 110 项探针。
- **对比度** —— 语义色调、品牌色与运行中墨色在浅/深色下满足 WCAG AA（文本 4.5:1，图形 3:1）。
- **版本** —— `src/sg/version.ts`、`nsh.json` 与两个外壳一致（`sg-v1.8.1`）。
- **Kit 契约** —— 进度裁剪/变换、Toast 位置响应、Dialog 居中、Sheet 原生动效、菜单行、Select 箭头、BorderBeam 圆锥渐变、BlurText/SpotlightCard rAF、FluidHighlight 对称内边距、DataTable 表头主题色。
- **消费方 lint** —— `lint-solid-glass.mjs --root <app>` 阻止消费方 UI 直接导入 `nsh/base` 的 `Select`/`Combobox`。
- **上游 pin** —— `theme/solid-glass.json` 与锁定的上游 CSS 哈希及 token 数量匹配。

## 仓库结构

| 路径 | 内容 |
| --- | --- |
| `theme/solid-glass.json`、`theme/solid-glass.lock.json` | 上游 Solid Glass token + 哈希 pin 与对齐说明 |
| `src/sg/**` | **公开层**：材质、动效、组件库、AI、Effects、图标、布局、渐进模糊、页面过渡、版本 |
| `src/sg/index.ts` | 唯一公开 barrel |
| `src/preview/**` | Components Preview：113 条清单、渲染器、规格与面板 |
| `src/pages/**`、`src/shell/**`、`App.tsx` | 演示画廊与窗口包装（不属于公开发布版） |
| `locales/**` | 中英演示文案（`en`、`zh-CN`），基于 `nsh/i18n` |
| `scripts/**` | 量化门禁、图标/Lucide 生成器、截图与 Pages 发布脚本 |
| `research/**` | 平台矩阵、AI 一致性矩阵、ReactBits/Liquid Glass 研究与归档探针 |
| `openspec/**` | 变更提案、规范与任务归档 |
| `docs/screenshots/**` | 当前 README 截图，来自实时构建 |
| `INTEGRATION.md` | 消费契约：布局、主题、品牌覆盖、清单、版本固定、迁移说明 |
| `AGENTS.md` | 仓库约束与构建门禁 |

## 发布（维护者）

GitHub Pages 在 `nsh-solid-glass.jixoai.com` 提供 `gh-pages` 分支。`scripts/publish-pages.sh` 重新构建 web 包，并在临时 worktree 更新该分支，不影响当前分支：

```sh
scripts/publish-pages.sh --dry-run   # 构建、暂存、验证；不提交不推送
scripts/publish-pages.sh --no-push   # 本地构建并提交
scripts/publish-pages.sh             # 构建、提交并推送 origin gh-pages
```

GitHub Releases 附带 `nsh-solid-glass-web.zip`（根目录静态站点）、`nsh-solid-glass-macos-arm64.zip`（ad-hoc 签名应用）与 `SHA256SUMS.txt`。

## 运行时与上游 pin

- **NSH 运行时：** 固定为 **0.10.1 (`b799cb0`)**，即已发布版本。`nsh check`、`nsh test`、`nsh build` 均基于它运行；`scripts/check-nsh-release.mjs` 报告新版本，便于移动 pin 前重新测试。0.10.1 的 `nsh/base` 类型文件声明 85 个组件导出（80 个 const JSX 组件、4 个函数 JSX 组件与 `AlertDialog` 模块）。
- **Solid Glass 主题：** 转录自 [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass)（提交见 `theme/solid-glass.lock.json`，记录 blob SHA、SHA-256、字节/行数、许可证与省略项）。`src/sg/materials.ts` 不直接写死 hex，颜色全部来自 `token()`。
- **更新主题 pin：** `node scripts/check-upstream-pin.mjs --check` → 检查 token 漂移 → `--update <commit-or-branch>` → 手工对齐 `theme/solid-glass.json`（解析 `var()`、遵循锁定记录的取整/省略说明）→ 运行完整构建门禁 → 一起提交 lock 与 theme。

## 致谢与归属

- **仓库许可证：** MIT，Copyright (c) 2026 jixoai —— 见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。
- **Solid Glass 主题：** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass)（MIT）。仅转录 token，不分发或导入 CSS。
- **Solid Glass agent/AI 组件：** 追溯固定提交上游的 MIT agent 组件，在 `src/sg/kit/ai.tsx` 与 `solid-ai.tsx` 中重写为原创 nsh TSX，未复制上游源码。一致性矩阵见 [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md)。
- **AI Elements：** 模式与命名受 [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) 启发；所有组件均为独立的 Solid Glass/nsh TSX 实现。
- **Effects：** 受 [ReactBits](https://www.reactbits.dev/)（MIT + Commons Clause v1.0）启发，以 Canvas/Shader/动效原生重写，无复制源码、无 React/Motion/GSAP/Three 依赖。矩阵见 [`research/reactbits.md`](research/reactbits.md)。
- **Liquid Glass 控件：** 设计语汇参考 Liquid Glass UI（MIT）与 Glass-HQ（MIT）；基于原生 `glassEffect` API 的独立 nsh TSX。说明见 [`research/liquid-glass.md`](research/liquid-glass.md)。
- **SmoothUI：** 动效时间思路（ease-out quint、200–300ms、blur focus）参考自 SmoothUI，记录于 `src/sg/motion.ts`。
- **NSH：** [longbridge/nsh](https://github.com/longbridge/nsh)，Apache-2.0。Lucide 图标表由本仓库脚本从固定版本 `lucide-static`（ISC）生成。
