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

### Requirement: 公共层 barrel 与文档

`src/sg/index.ts` MUST 导出 `AppShell` 与布局类型；`INTEGRATION.md` 与 README/AGENTS MUST 将 `src/sg/layout.tsx` 纳入公共层并说明 demo wrapper 与 `nsh.json` 窗口配置；交付后 MUST 打 tag `sg-v1.1.0`。

#### Scenario: 契约一致

- **WHEN** 消费方按更新后的 INTEGRATION.md 接入 layout
- **THEN** import 路径、props 列表、窗口配置示例与 tag 说明可用且与代码一致
