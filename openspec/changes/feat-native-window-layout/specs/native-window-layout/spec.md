# native-window-layout 增量

## ADDED Requirements

### Requirement: 隐藏标题栏与原生窗口契合

AppShell MUST 在桌面平台使用隐藏标题栏与自绘标题栏行，MUST 通过 `titleBar()` 为系统窗口控件留出空间并设置拖拽区，交互子元素 MUST 不拖拽窗口。

#### Scenario: 桌面标题栏正确避让

- **WHEN** 在 macOS / Windows / Linux 桌面端渲染 AppShell
- **THEN** 自定义标题栏高度取自 `titleBar().height`，左侧/右侧分别保留 `titleBar().left` / `titleBar().right` 的系统控件空间，标题栏背景 `desktop={{ windowDrag: true }}` 且按钮/输入等交互元素保持可点击

#### Scenario: 窗口材质与透明背景

- **WHEN** 平台支持窗口系统材质（macOS `backdrop`、Windows `backdrop`、iOS `backdropMaterial`）且窗口允许透明
- **THEN** Shell 应用对应系统材质；不支持的平台（Linux/未知）使用不透明/半透明降级且内容可读

### Requirement: 安全区与窄窗响应式

Shell MUST 尊重平台安全区并结合窗口宽度调整布局，窄窗时折叠次要区域而不隐藏唯一操作路径。

#### Scenario: 窄窗布局

- **WHEN** 窗口宽度低于设定断点（或 `windowSize()` 报告窄尺寸）
- **THEN** 侧栏折叠为紧凑模式/抽屉或等效方案，主内容不横向溢出，仅内容区域滚动

### Requirement: Layout 页真实布局展示

`src/pages/Layout.tsx` MUST 以真实可交互布局展示 ResizablePanelGroup、DockArea、滚动 + 玻璃 header/dock、标题栏/安全区与平台能力矩阵。

#### Scenario: 布局交互可验证

- **WHEN** 用户在 Layout 页拖动 resizable 分隔条、滚动内容到玻璃边缘、切换主题/窗口宽度
- **THEN** 面板尺寸受最小尺寸约束、内容在玻璃 header/dock 下渐进模糊、布局与主题实时更新
