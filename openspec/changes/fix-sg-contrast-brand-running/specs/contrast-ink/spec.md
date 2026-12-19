# contrast-ink Specification Delta

## ADDED Requirements

### Requirement: 品牌色与运行中状态 ink MUST 达 WCAG AA 且保留色相

公共层的品牌色（`token("brand")`）与运行中状态（`status-running`）用于文本/有意义图标时 SHALL 通过可访问语义 ink helper 取得前景色，在 light/dark 的 background/card/panel 面上 MUST 达 WCAG AA（文本 ≥4.5:1，有意义的图形/图标 ≥3:1），并保留品牌/状态色相；`scripts/check-contrast.mjs` SHALL 校验这些组合并在源码回退到原始 token 时失败；不得修改 `theme/solid-glass.json`。

#### Scenario: 浅色面上的品牌/运行中文本与图标

- **WHEN** 在 `light` 主题渲染 `Link tone="brand"`、激活导航图标、Alert/Toast info 图标、AI source/prompt 强调、file "renamed" 标记、AI running 文本/spinner、`Dot` busy
- **THEN** 每个使用点的对比度达到 4.5:1（文本）或 3:1（有意义图标），`check-contrast.mjs --report` 输出对应比值

#### Scenario: 回退原始 token 可红

- **WHEN** 任一已审计使用点改回裸 `token("brand")` / `token("status-running")`
- **THEN** `node scripts/check-contrast.mjs`（含 `--self-test`）非零退出并指出该文件与规则
