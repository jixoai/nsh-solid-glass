# native-glass 增量

## ADDED Requirements

### Requirement: 原生 mask + backdropFilter 渐进模糊

`src/sg/progressive-blur.tsx` MUST 以 nsh 0.10 的原生 `backdropFilter` + `maskImage` 叠层实现渐进模糊，不得再依赖 band/steps 模拟或 fork 补丁假设。

#### Scenario: 叠层渐变遮罩

- **WHEN** 渲染方向为 `top`、层数 N、最大模糊 R 的 ProgressiveBlur
- **THEN** 每层都是覆盖整个区域的 View，`backdropFilter` 半径按层数从弱到强递增，`maskImage` 线性渐变把每层限制在对应深度内，最强层只在强边缘、最弱层延伸最远

#### Scenario: 无模糊平台显式降级

- **WHEN** 平台不绘制 backdropFilter（Linux/GPUI）
- **THEN** 组件/页面提供并说明 fading `backgroundImage` 的 opaque 降级，不宣称玻璃模糊生效

### Requirement: continuous 圆角材料

`src/sg/materials.ts` 中所有圆角玻璃表面 MUST 使用 `borderCurve: "continuous"`，胶囊形状除外。

#### Scenario: 材质统一超椭圆圆角

- **WHEN** 任一 pane/panel/popover/control/field/primary 材料被渲染
- **THEN** 其样式包含 `borderCurve: "continuous"` 且 `borderRadius` 仍来自 `R` 常量；`R.pill` 保持胶囊

### Requirement: 旧研究归档

旧 fork 补丁与探针 MUST 归档到 `research/archive/` 并在 `research/README.md` 说明已被 nsh 0.10 原生能力取代，且不参与 `nsh build`/`nsh test` 发现。

#### Scenario: 归档后可构建

- **WHEN** 执行 `nsh check`、`nsh test`、`nsh build`
- **THEN** 均退出 0，且 `research/corner-shape/probe` 不再被当作测试/应用入口发现
