# platform-matrix 增量

## ADDED Requirements

### Requirement: 全平台 scope

README、AGENTS 与 `src/pages/Platform.tsx` MUST 将平台范围定义为 nsh 全平台（macOS、Windows、Linux、iOS、Android、web；GPUI/TUI 说明为嵌入目标），并逐平台记录模糊/圆角/窗口 chrome/安全区能力与降级。

#### Scenario: 矩阵事实一致

- **WHEN** 对照 nsh 0.10 文档与仓库矩阵/文案
- **THEN** 不再出现「仅 macOS/Windows/web、其他 out of scope」的旧口径；macOS 掩码 blur 为原生而非 fork 补丁；Linux/GTK 与 GPUI 无 backdrop 并给出 fading backgroundImage 的 opaque 降级说明；连续圆角平台列表与 nsh 文档一致（iOS/Android/macOS/Linux + Chromium web；Windows/GPUI 为圆角）

#### Scenario: 验证边界诚实

- **WHEN** 记录平台验收证据
- **THEN** 明确列出本机实测平台（macOS/web）与未实测平台（Windows/Linux/iOS/Android），未实测平台不标「已验证」
