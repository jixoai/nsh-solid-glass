# native-glass-root Specification Delta

## ADDED Requirements

### Requirement: 原生玻璃布局的透明 root

`AppShell` 与 `NativeShell` 的 root 在 nativeGlass 平台 SHALL 透明；回退平台（web/Linux/Android/terminal）SHALL 保留 `token("background")`，且回退侧栏填充保持可读。无系统材质的嵌入宿主（如 GPUI）SHALL 通过 `nativeGlass={false}` 取得相同回退（root 背景 + 侧栏填充）。内容列 SHALL 承载 `token("background")`（或 `contentFill()`）。macOS 上 rail/sidebar 与 NativeShell 侧栏标题带 SHALL 使用 `backdrop.blending = "behindWindow"`，使桌面透过系统材质可见；抽屉浮于页面时 SHALL 用 `withinWindow` 模糊页面；web/Linux 的回退填充 MUST 保持可读。

#### Scenario: macOS 原生窗口

- **WHEN** 在 `window.transparent: true` 的 macOS 窗口渲染任一布局
- **THEN** root 无 backgroundColor，内容列有背景，侧栏材质透出桌面

#### Scenario: web 回退

- **WHEN** 在 web 平台渲染
- **THEN** root 保留背景、内容列有背景、侧栏仍绘制 token 回退填充
