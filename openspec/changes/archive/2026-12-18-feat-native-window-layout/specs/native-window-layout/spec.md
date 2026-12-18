# native-window-layout 增量

## ADDED Requirements

### Requirement: 隐藏标题栏与原生窗口契合

AppShell MUST 在桌面平台使用隐藏标题栏，并优先使用 `nsh/base` 的原生 `<TitleBar>`（或等价的系统控件避让与拖拽区），交互子元素 MUST 保持可点击、不拖拽窗口；非桌面平台 MUST 使用应用自有标题栏高度与 `safeAreaInsets().top`。

#### Scenario: 桌面标题栏正确避让

- **WHEN** 在 macOS / Windows / Linux 桌面端渲染 AppShell
- **THEN** 标题栏（原生 `<TitleBar>`）避开系统窗口控件（左侧 traffic lights / 右侧 caption buttons）并支持拖拽与双击；按钮/输入等交互元素保持可点击；若手工处理边距则使用 `titleBar()` 的 `height`/`left`/`right`

#### Scenario: 非桌面平台标题栏

- **WHEN** 在 iOS / Android / web 渲染 AppShell（`titleBar()` 为零值）
- **THEN** 标题栏高度使用应用自有常量并叠加 `safeAreaInsets().top` / `env(safe-area-inset-*)`，不出现 0 高度或控件遮挡

#### Scenario: 窗口材质与透明背景

- **WHEN** 平台支持窗口系统材质（macOS/Windows `backdrop`、iOS `backdropMaterial`）且窗口允许透明
- **THEN** Shell 应用对应系统材质；不支持的平台（Linux/GTK、GPUI、未知）使用不透明/半透明降级且内容可读（与 `feat-native-glass` 的降级口径一致）

### Requirement: 安全区与窄窗响应式

Shell MUST 尊重平台安全区并结合 `windowSize()` / `horizontalSizeClass` 调整布局，窄窗时折叠次要区域而不隐藏唯一操作路径。

#### Scenario: 窄窗布局

- **WHEN** 窗口宽度低于设定阈值（或 `windowSize()` / `horizontalSizeClass` 报告 compact）
- **THEN** 侧栏折叠为紧凑模式/抽屉或等效方案，主内容不横向溢出，仅内容区域滚动

### Requirement: Layout 页真实布局展示

`src/pages/Layout.tsx` MUST 以真实可交互布局展示 ResizablePanelGroup、DockArea、滚动 + 玻璃 header/dock、标题栏/安全区与平台能力矩阵。

#### Scenario: 布局交互可验证

- **WHEN** 用户在 Layout 页拖动 resizable 分隔条、滚动内容到玻璃边缘、切换主题/窗口宽度
- **THEN** 面板尺寸受最小尺寸约束、内容在玻璃 header/dock 下渐进模糊、布局与主题实时更新
