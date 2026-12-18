# continuous-corners 增量

## ADDED Requirements

### Requirement: 全仓超椭圆圆角默认启用

全部圆角样式 MUST 使用 nsh 原生 `borderCurve: "continuous"`；`src/sg/materials.ts` MUST 提供统一 `corners(radius)` helper，页面/壳/预览不得保留裸 `borderRadius` 圆形圆角；Tailwind `rounded-*` 类字符串 MUST 同时带 `corner-squircle`。

#### Scenario: 样式圆角全部连续

- **WHEN** 渲染任一设置圆角的 View（shell、pages、showcase、preview、materials）
- **THEN** 其样式包含 `borderCurve: "continuous"`（或经 `corners(radius)` 生成），圆角数值保持不变；web Chromium 计算样式为 `corner-shape: superellipse(...)`

#### Scenario: 类名圆角全部连续

- **WHEN** 检查任一含 `rounded` 工具类的 class 字符串
- **THEN** 字符串包含 `corner-squircle`；胶囊（`rounded-full` 或半高半径）仍渲染为胶囊

### Requirement: 圆角门禁防回退

仓库 MUST 提供 `scripts/check-corners.mjs` 扫描 tracked `src/**`，发现裸 `borderRadius` 或缺少 `corner-squircle` 的圆角类字符串时非零退出，并接入 CI。

#### Scenario: 门禁绿与红路径

- **WHEN** 运行 `node scripts/check-corners.mjs`
- **THEN** 当前代码 0 命中退出 0；植入裸 `borderRadius` 或去掉 `corner-squircle` 时非零退出并打印 `file:line`
