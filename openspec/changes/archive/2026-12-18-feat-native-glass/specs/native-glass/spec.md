# native-glass 增量

## ADDED Requirements

### Requirement: 原生 mask + backdropFilter 渐进模糊

`src/sg/progressive-blur.tsx` MUST 以 nsh 0.10 的原生 `backdropFilter` + `maskImage` 叠层实现渐进模糊，不得再依赖 band/steps 模拟或 fork 补丁假设。

#### Scenario: 叠层渐变遮罩

- **WHEN** 渲染方向为 `top`、层数 N、最大模糊 R 的 ProgressiveBlur
- **THEN** 每层都是覆盖整个区域的 View，`backdropFilter` 半径按层数从弱到强递增，`maskImage` 线性渐变把每层限制在对应深度内，最强层只在强边缘、最弱层延伸最远

#### Scenario: 无模糊平台显式降级（Linux/GTK、GPUI）

- **WHEN** 平台不绘制 backdropFilter（Linux/GTK 与 GPUI；GPUI 也不绘制 maskImage）
- **THEN** 组件使用 fading `backgroundImage` 的 opaque 降级，页面明确标注该平台走降级，不宣称玻璃模糊生效；Linux/GTK 与终端由 `nativeMode()` 自动选择，GPUI 嵌入宿主需显式传入 `mode: "fallback"`（`platform` 只上报宿主 OS）

### Requirement: continuous 圆角材料

`src/sg/materials.ts` 中带圆角的玻璃材料（`pane`、`panel`、`popover`、`control`、`field`、`primary`、`badge`）MUST 使用 `borderCurve: "continuous"`；无自身圆角的 `selected`/`hovered`/`well`/`knob` 不在此列。

#### Scenario: 材质统一超椭圆圆角

- **WHEN** 上述任一材料被渲染
- **THEN** 其样式包含 `borderCurve: "continuous"` 且 `borderRadius` 仍来自 `R` 常量；Windows/GPUI 由平台回落为同半径圆角（文档如实说明）

#### Scenario: 胶囊保持胶囊

- **WHEN** 渲染使用 `R.pill`（`badge` 或半高圆角）的形状
- **THEN** 结果仍是胶囊形，不被 continuous 曲线破坏

### Requirement: 旧研究归档

旧 fork 补丁与探针 MUST 归档到 `research/archive/` 并在 `research/README.md` 说明已被 nsh 0.10 原生能力取代，且不参与 `nsh build`/`nsh test` 发现。

#### Scenario: 归档后可构建

- **WHEN** 执行 `nsh check`、`nsh test`、`nsh build`
- **THEN** 均退出 0，且 `research/corner-shape/probe` 不再被当作测试/应用入口发现
