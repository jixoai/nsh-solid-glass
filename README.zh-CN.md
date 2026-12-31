<div align="center">

# nsh-solid-glass

**Solid Glass —— 一套 shadcn/ui 主题 —— 以原生 NSH 组件库的形式完整重建。**

一套主题、**281 个组件 · 3 种窗口外壳 · 22 个实时页面**，由原生 AppKit / Win32 / GTK / UIKit / Android 视图与 WebAssembly 渲染。没有 webview，没有静态假控件。

[在线演示](https://nsh-solid-glass.jixoai.com/) · [下载](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [集成契约](INTEGRATION.md) · [主题 JSON](theme/solid-glass.json)

**语言**  
[English](README.md) · 简体中文 · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · 版本 `sg-v2.13.2` · MIT

</div>

## 设计语言

| Components Preview — 浅色 | Controls — 浅色 |
| --- | --- |
| ![Components Preview 浅色](docs/screenshots/preview-light.webp) | ![Controls 浅色](docs/screenshots/controls-light.webp) |
| **Forms — 浅色** | **Navigation — 浅色** |
| ![Forms 浅色](docs/screenshots/forms-light.webp) | ![Navigation 浅色](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — 浅色** | **NativeShell — 浅色** |
| ![Progressive Blur 浅色](docs/screenshots/progressive-blur-light.webp) | ![NativeShell 浅色](docs/screenshots/native-shell-light.webp) |
| **Overlays — 深色** | **Components Preview — 深色** |
| ![Overlays 深色](docs/screenshots/overlays-dark.webp) | ![Components Preview 深色](docs/screenshots/preview-dark.webp) |
| **Collections — 深色** | **UnifiedShell — 深色** |
| ![Collections 深色](docs/screenshots/collections-dark.webp) | ![UnifiedShell 深色](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — 深色** | **Effects — 深色** |
| ![AI Elements 深色](docs/screenshots/ai-dark.webp) | ![Effects 深色](docs/screenshots/effects-dark.webp) |

每张图都来自本仓库的实时构建。 **过期截图说明：** 这 12 张截图早于统一外壳头部（品牌移入顶栏）；需要在下一个版本重新截取，不属于本次头部改动。

## 亮点

- **原生材质，一套主题。** 颜色全部经 `token()` 来自 `theme/solid-glass.json`；表面采用 Solid Glass 边缘配方（边缘高光 + 内侧细线 + 外边线 + 接触阴影 + 暗部），不在表面铺渐变。按厚度分层：panel < card < popover。
- **完整组件库。** 39 个模块、281 个公开组件：操作、展示、表单（日期时间、取色器、Emoji、OTP、数字）、导航、浮层、数据集合、工具栏/菜单、AI Elements、Effects、语音 HUD、动效件与 Liquid Glass 控件。
- **三种窗口外壳，同一套契约。** `AppShell`（Glass Shell / Floating Canvas）、`NativeShell`（原生 vibrancy、分组侧栏、手机底栏）与 `UnifiedShell`（统一工具栏、悬浮原生窗口控件）共用内部核心（`src/sg/shell-core.tsx`）与同一组属性契约：`contentMode: "padded" | "fill"`、`statusLeft`/`statusRight`/`showStatusBar`、`onCollapsedChange`、`sidebarBlur`、`floatingCanvas`/`floatingPanels`。按产品形态三选一——决策矩阵见 [INTEGRATION.md](INTEGRATION.md)。
- **连续圆角与统一动效。** 每个圆角携带 `borderCurve: "continuous"`（超椭圆）；嵌套圆角保持同心。所有时长与曲线来自 `MOTION`；页面切换使用共享边界与成对玻璃模糊。
- **渐进式模糊。** 多层遮罩背景模糊，用于头部、Dock 与侧栏边缘；随滚动自动显隐，无背景模糊的平台使用不透明回退。
- **平台如实呈现。** macOS、Windows、Linux/GTK、iOS、Android 与 Web；GPUI、TUI 为文档化嵌入目标。macOS、Windows 与 Web 已在真实主机实测，其他平台仅文档说明。在 Windows 11 上，演示用不透明带边框的云母（Mica）窗口打开（`<Window transparent={false} backdrop="window">` 与 `capabilities.windows: true`），由 nsh 绘制原生窗口按钮，三个外壳统一以 `windowBackdrop="window"` 在窗口材质上着色，不挂每视图模糊。
- **双语演示界面。** 所有可见文案位于 `locales/*.en.yml` 与 `*.zh-CN.yml`，运行时经 `nsh/i18n` 切换。
- **量化门禁。** 81 个测试文件、1070 个测试，加上仓库门禁（圆角、动效、i18n、组件覆盖、对比度、AI 一致性、版本、消费方 lint、上游 pin）在 CI 运行。

## 速览

| | |
| --- | --- |
| **组件** | 39 个模块、281 个公开组件 · 140 个交互式 Preview 条目 |
| **页面** | 22 个实时页面 —— 首页为 Components Preview |
| **外壳** | `AppShell` · `NativeShell` · `UnifiedShell`（同一契约 + 共用核心） |
| **测试** | 81 个文件、1070 个测试；CI 运行 `nsh check` · `nsh test` · `nsh build` |
| **运行时与版本** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## 运行

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

需要 NSH CLI（`nsh` 0.11.1+）。作为库使用时，把本仓库固定在 `sg-v2.13.2` 的 git submodule，并引入 `src/sg/index.ts`。完整契约（布局、主题与品牌覆盖、组件清单、平台矩阵、门禁与迁移说明）见 [INTEGRATION.md](INTEGRATION.md)。

- **Agent 文档。** [消费方 skill](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · 文档站 [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## 链接

- [INTEGRATION.md](INTEGRATION.md) —— 消费方契约
- [平台矩阵](research/platform-matrix-0.10.md)
- [应用图标标准：Vitro（macOS 超椭圆圆角玻璃质感）](docs/ICONS.md)
- [AI 一致性](research/solid-glass-ai-parity.md) · [Effects](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [发布](https://github.com/jixoai/nsh-solid-glass/releases) · [在线演示](https://nsh-solid-glass.jixoai.com/)

## 归属

MIT © 2026 jixoai —— 见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。主题转录自 [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass)（MIT）；AI 组件基于固定提交的上游 Solid Glass 追溯重写；Effects 受 [ReactBits](https://www.reactbits.dev/) 启发；AI 模式受 [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements) 启发；运行时为 [longbridge/nsh](https://github.com/longbridge/nsh)（Apache-2.0）。
