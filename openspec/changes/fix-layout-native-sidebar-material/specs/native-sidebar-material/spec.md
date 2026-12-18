# native-sidebar-material 增量

## ADDED Requirements

### Requirement: 侧栏原生玻璃材质优先

macOS/Windows/iOS 上，`AppShell` 与 `NativeShell` 的侧栏/rail/drawer MUST 仅使用原生 backdrop 材质，MUST NOT 叠加应用 `backgroundColor` 或 `backdropFilter`；仅当平台无原生玻璃材质（web/Linux/Android/GPUI/TUI）时 MUST 使用应用背景填充与 `backdropFilter` 作为可读回退。

#### Scenario: 原生平台不覆盖材质

- **WHEN** 在 macOS/Windows/iOS 渲染两个 layout 的侧栏
- **THEN** 侧栏样式不含应用背景色/backdropFilter，系统 backdrop（macos sidebar/withinWindow、windows blur、ios regular）可见

#### Scenario: 非原生平台回退

- **WHEN** 在 web/Linux 等渲染侧栏
- **THEN** 侧栏保留现有 token 背景填充与 backdropFilter（web 明暗可读），web 截图与之前一致
