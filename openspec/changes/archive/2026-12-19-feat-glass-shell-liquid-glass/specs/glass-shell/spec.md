# glass-shell 增量

## ADDED Requirements

### Requirement: 浮动画布为可选布局，默认保持向后兼容

`AppShell` 与 `NativeShell` MUST 新增 `floatingCanvas?: boolean`（默认 `false`）和 `floatingPanels?: FloatingPanels`（默认 `undefined`）。未传 `floatingCanvas` 或传 `false` 时，两个布局的现有结构、testID、根透明度、rail/sidebar 填充、TitleBar 填充、dock、drawer、移动端底栏、安全区与 `nativeGlass` 语义 MUST 与 `sg-v1.3.2` 完全一致；新布局不得改变既有消费方的渲染结果。

#### Scenario: 默认布局不变

- **WHEN** 消费方不传 `floatingCanvas`/`floatingPanels` 渲染任一公共布局
- **THEN** 现有 `sg-shell`/`native-shell` 结构、testID 和平台分支保持原样，原有测试无需修改即可通过

#### Scenario: 显式关闭

- **WHEN** 消费方传 `floatingCanvas={false}`
- **THEN** 渲染结果与未传该 prop 的经典布局一致

### Requirement: 全窗玻璃 chrome 与单一浮动内容面

`floatingCanvas` 为真时，布局 MUST 只绘制一个覆盖整窗的 chrome 层（`sg-shell-chrome` / `native-chrome`）与一个浮动内容面（`sg-shell-canvas` / `native-canvas`）：

- chrome 层承载平台材料：macOS 使用 `macos={{ backdrop }}` 的 sidebar/window 材料与 `behindWindow`（drawer 用 `withinWindow`），Windows 使用 `windows={{ backdrop: { material: "blur" } }}`，iOS 使用 `ios={{ backdropMaterial }}` 并搭配正的 `backdropFilter` 半径；无系统材料的后端使用 `floatingChrome()` 的 token 混合 tint + `BLUR.pane`；Linux/GTK、GPUI、TUI 使用不透明 tint。
- `TitleBar`、rail/sidebar、Windows 横向导航条 MUST 在 chrome 层上保持 app 填充透明（不再有独立的不透明 top/left 容器）；系统控件占位（macOS 红绿灯、Windows caption 按钮）仍由 `TitleBar` 保留。
- 浮动内容面 MUST 使用 `floatingSurface()`：`token("card")` 高不透明度、`backdropFilter: BLUR.pane`、`corners(R.floating)`（`R.floating = 18`）、rim/inner hairline/edge/contact/ambient shade，并设置 `overflow: "hidden"`；页面滚动、ambient light、状态 dock/status bar 位于该面内部，dock 的 ramp 仍在内容下缘。
- 内容面 MUST 与 chrome 保持 `FLOATING_INSET`（桌面 12 pt；紧凑 8 pt）的 inset 与软阴影，形成“浮动大圆角卡片”，而不是通栏内容。

#### Scenario: 浮动画布的层次

- **WHEN** 在 macOS 或 web 上以 `floatingCanvas` 渲染布局
- **THEN** 只有一个全窗 chrome 层和一个浮动内容面；顶部栏与侧栏没有自己的不透明背景；内容面有连续圆角、边缘高光、阴影和外边距

#### Scenario: 状态栏不被复制

- **WHEN** `AppShell` 开启 `showStatusDock` 或 `NativeShell` 提供 `statusBar`
- **THEN** dock/status bar 只出现在浮动内容面内部，不新增独立的不透明容器

### Requirement: 可选底部/右侧面板槽位

`floatingPanels` MUST 是一个可选对象：

```ts
type FloatingPanels = {
  bottom?: JSX.Element;
  right?: JSX.Element;
  bottomHeight?: number;   // 默认 200
  rightWidth?: number;     // 默认 300
  collapseBelow?: number;  // 默认 1100
};
```

底部与右侧槽位 MUST 位于浮动内容面内部，作为 app 自绘的内嵌 pane（`floatingPanel()`、`concentric(R.floating, FLOATING_PANEL_GAP)`、1 pt `border` 分隔），而不是独立的不透明 top/left 容器。只有消费方传入对应字段时才挂载；未传时不得渲染占位、分隔线或预留空间。

槽位 MUST 仅在 `platform.desktop` 且窗口宽度 ≥ `collapseBelow` 时渲染；低于该阈值时槽位 MUST 卸载，内容面重新占满，且不得出现水平滚动、假面板或把消费方内容换入替身面板。

#### Scenario: 默认没有面板

- **WHEN** 消费方只传 `floatingCanvas`，不传 `floatingPanels`
- **THEN** 没有底部/右侧槽位、没有分隔线、没有预留空间

#### Scenario: 宽桌面渲染面板

- **WHEN** 桌面窗口宽度 ≥ `collapseBelow` 且传入 `floatingPanels.bottom`/`.right`
- **THEN** 两个槽位在浮动内容面内部按其尺寸渲染，内容页让出空间且保持可滚动

#### Scenario: 窄窗口安全卸载

- **WHEN** 窗口宽度低于 `collapseBelow` 或不是桌面
- **THEN** 两个槽位都不挂载，内容面占满可用区域，没有水平滚动或假面板

### Requirement: 响应式、安全区与两种布局的导航契约

浮动画布 MUST 在 `AppShell` 与 `NativeShell` 的既有响应式模式中保持导航可达：

- `AppShell` 的 full/compact/drawer rail、`NativeShell` 的 full/collapsed/drawer/horizontal/mobile 模式都 MUST 继续工作；drawer 浮在内容面之上，不改变内容面的圆角与阴影。
- 手机/窄窗口使用 8 pt 内容面 inset；`NativeShell` 的底栏浮在内容面之上；面板永不渲染。
- `safeAreaInsets()`/`env(safe-area-inset-*)` MUST 继续计入 chrome 与内容面；iOS 的 `backdropMaterial` 必须搭配正的 `backdropFilter` 半径；Windows 的 `titleBar().right` caption 区域保持可点。
- `renderPage`/`PageStack`/共享元素过渡 MUST 继续在浮动内容面内工作。

#### Scenario: 手机与抽屉

- **WHEN** 在手机宽度或 drawer 模式下使用浮动画布
- **THEN** 内容面保持 8 pt inset，底栏/抽屉浮在其上，面板不渲染，所有页面仍可到达

#### Scenario: 安全区

- **WHEN** 带刘海/底部 home indicator 的设备渲染浮动画布
- **THEN** chrome 与内容面都避开安全区，滚动内容不被系统栏遮挡

### Requirement: 平台降级不伪装透明或玻璃

浮动画布 MUST 按后端如实降级：

- macOS/Windows/iOS 有系统材料时，chrome 使用系统材料，内容面保持高不透明度 `card`。
- web/Windows 无系统材料但有 `backdropFilter` 时，chrome 使用 `floatingChrome()` 的 tint + blur。
- Linux/GTK、GPUI、TUI 无 backdrop 时，chrome 使用不透明 tint；内容面仍用 `card` 保持可读；不得宣称透明窗口或系统材料存在。
- `nativeGlass={false}` MUST 继续强制 fallback（GPUI/嵌入宿主），不得在无材料后端绘制透明根。

#### Scenario: Linux/GPUI 降级

- **WHEN** 在 Linux/GTK 或 GPUI 以浮动画布渲染
- **THEN** chrome 是不透明 token tint，内容面是可读的高不透明度卡片，没有 blur 或透明窗口的假象

### Requirement: 新材质只用既有 token，圆角与动效走共享词汇

新增样式 MUST 不修改 `theme/solid-glass.json`，不新增主题 token，不使用字面 hex：

- `R.floating = 18` 为新增常量；`R.card`、`R.control`、`R.pill` 不改。
- `floatingSurface()`、`floatingChrome()`、`floatingPanel()` MUST 只使用 `card`、`background`、`panel`、`border`、`glass-*` 等既有 token。
- 所有圆角 MUST 通过 `corners()`；内嵌面板 MUST 通过 `concentric()`；所有状态变化 MUST 通过 `motion()`/`popupMotion()`，不得新增裸 `transitionDuration`/`transitionTimingFunction`。
- `reduceMotion()` 为真时，布局不得播放展开/位移动画；阴影/颜色仍立即落到最终状态。

#### Scenario: 主题与圆角门禁

- **WHEN** 渲染浮动画布与面板
- **THEN** `check-corners`、`check-motion` 与 `check-neutrality` 通过，light/dark 跟随 `colorScheme()`，没有新增主题 token

### Requirement: 公共导出、预览、文档与测试

`AppShell`/`NativeShell` 的新 prop 与 `FloatingPanels` MUST 从 `src/sg/index.ts` 导出；`FloatingPanels`、`R.floating`、`FLOATING_INSET`、`FLOATING_COMPACT_INSET`、`FLOATING_PANEL_GAP`、`floatingSurface`、`floatingChrome`、`floatingPanel` MUST 出现在 `INTEGRATION.md` 的公共清单。预览 MUST 为两个 shell 增加 `floating`、`floating + panels` 变体，并保留 classic 变体；测试 MUST 覆盖默认不变、chrome/card、面板按阈值出现/卸载、drawer/mobile、`nativeGlass={false}` 与 light/dark。

#### Scenario: 契约可发现

- **WHEN** 消费方只读 `INTEGRATION.md` 与 `src/sg/index.ts`
- **THEN** 能找到 `floatingCanvas`、`floatingPanels`、新常量与材质，并知道经典布局仍是默认

#### Scenario: 预览可操作

- **WHEN** 在 Components Preview 选择 `AppShell`/`NativeShell` 的 `floating` 变体
- **THEN** 渲染真实浮动画布（不是截图/静态 mock），可切换 light/dark 与面板
