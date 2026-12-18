# sg-public-layout 增量

## ADDED Requirements

### Requirement: 公共 AppShell 布局组件

`src/sg/layout.tsx` MUST 导出 `AppShell` 及类型，提供 brand、nav items/active/onNavigate、title/subtitle、headerActions/headerMeta、content、status/footer 槽位，内建响应式 rail/drawer、TitleBar + 平台 backdrop、ambient light 与渐进模糊 dock；MUST NOT 依赖 `src/pages/**` 或 `src/shell/**`。

#### Scenario: 消费方注入自己的导航与内容

- **WHEN** 消费方渲染 `<AppShell items={...} activeId={...} onNavigate={...} brand={...}>{content}</AppShell>`
- **THEN** 侧栏按 group 显示 items，点击触发 onNavigate 并切换 active 样式，标题/状态栏使用传入槽位与内容；不依赖 demo registry

#### Scenario: 响应式与平台材质内建

- **WHEN** 窗口宽度/平台变化（宽屏、紧凑、窄窗）
- **THEN** rail 按 full/compact/drawer 切换并可开关抽屉，标题栏/安全区/backdrop/ambient light/dock 渐进模糊行为与 demo 原壳一致

### Requirement: 公共 NativeShell 原生布局组件

`src/sg/native-shell.tsx` MUST 导出 `NativeShell` 及类型，提供 macOS 原生应用风格的统一窗口 chrome：单一全宽 `TitleBar` 内分侧栏 vibrancy 带与工具栏带（独立填充），traffic lights 位于侧栏顶带，约 192 pt 展开侧栏含分组/图标/标签/可选计数/搜索槽/页脚与单一圆角选中行，折叠后侧栏完全隐藏、31 pt 圆形玻璃开关移入工具栏；工具栏约 44 pt，标题 14 pt + 副标题 11 pt，全胶囊动作组、圆形独立动作与 31 pt 搜索胶囊；内容面独立于半透明 chrome；窄桌面保留抽屉与紧凑工具栏；Windows 将一级导航移为横向导航条；手机使用底部 4 项 + More 与 More BottomSheet。MUST NOT 依赖 `src/pages/**` 或 `src/shell/**`，并 MUST 与既有 `AppShell` 共存。

#### Scenario: 展开 / 折叠 / 窄窗 / 手机

- **WHEN** 消费方渲染 `<NativeShell items activeId onNavigate brand ...>` 并在宽屏、折叠、窄桌面、手机宽度间切换
- **THEN** 侧栏按分组显示选中行与计数，折叠隐藏侧栏并把开关移入工具栏，窄桌面打开抽屉，手机显示底部导航且 More 打开完整分组列表；导航回调与标题跟随 active id

### Requirement: 双布局 barrel 与文档

`src/sg/index.ts` MUST 同时导出 `AppShell`、`NativeShell` 与布局类型；`INTEGRATION.md`、README 与 AGENTS MUST 说明两种布局的适用场景（glass = 经典开发工具/画廊壳带 dock；native = macOS/Windows 原生应用壳）、各自 API 与 demo wrapper，并记录 `sg-v1.1.0`。

#### Scenario: 选择正确的壳

- **WHEN** 消费方决定使用 glass 还是 native 布局
- **THEN** 文档给出场景、import、窗口配置与平台回退说明，且与代码导出一致
