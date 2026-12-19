# liquid-controls 增量

## ADDED Requirements

### Requirement: `LiquidButton` 使用真实原生玻璃

`src/sg/kit/liquid.tsx` MUST 导出 `LiquidButton`、`LiquidButtonProps`、`LiquidMaterial`、`WebLiquidMode`、`LiquidTier` 与 `liquidTier()`，并由 `src/sg/index.ts` 导出。

`LiquidButton` MUST 支持：

```ts
label?, children?, icon?, iconRight?,
size?: "sm" | "md" | "lg",
tone?: "glass" | "primary" | "destructive",
material?: "regular" | "clear",
shape?: "capsule" | "rounded",
tint?: string,
interactive?: boolean,
glass?: "auto" | "off",
webGlass?: "off" | "css" | "shader",
loading?, disabled?, selected?, fullWidth?,
accessibilityLabel?, accessibilityHint?, onPress?, style?, testID?
```

在 iOS 26+、macOS 26+、Android 13+ 且 `glass !== "off"` 时，MUST 使用 `nsh/base` 的 `Button` 与 `liquidControl()`：

- `glassEffect` 为 `regular` 或 `clear`；当 `interactive` 为真且平台支持交互玻璃（iOS 26、macOS 27、Android 13+）时使用 `regular interactive` / `clear interactive`；macOS 26 只使用非交互材料。
- `glassTintColor` 取 `tone`/`tint` 对应的既有 token（默认 `glass-control` 或 `primary`），不得写死 hex。
- 同时保留 `backdropFilter: BLUR.pane`、token 填充、rim/hairline/edge/shadow 与 focus ring，作为不支持玻璃时的真实模糊降级。
- `shape: "capsule"` 使用 `R.pill`；`"rounded"` 使用 `R.control`；两者都通过 `corners()`。
- 原生交互玻璃负责按压 swell/highlight；不得再叠加 Canvas 或 shader 仿制层。

#### Scenario: 支持平台使用原生玻璃

- **WHEN** 在 iOS 26/macOS 26/macOS 27/Android 13+ 渲染 `LiquidButton`
- **THEN** 按钮带 `glassEffect` 与主题 `glassTintColor`；macOS 27/iOS 26/Android 13+ 的 `interactive` 生效；macOS 26 使用非交互材料

#### Scenario: 胶囊与圆角

- **WHEN** `shape` 为 `"capsule"` 或 `"rounded"`
- **THEN** 分别得到 `R.pill` 胶囊与 `R.control` 连续圆角，且 `check-corners` 通过

### Requirement: `LiquidMenu` 可展开且复用原生菜单行为

`src/sg/kit/liquid.tsx` MUST 导出 `LiquidMenu` 与 `LiquidMenuProps`，并支持：

```ts
trigger, items?: MenuAction[], children?,
open?, defaultOpen?, onOpenChange?,
placement?, align?, offset?,
material?: "regular" | "clear",
expand?: boolean,
glass?: "auto" | "off",
webGlass?: "off" | "css" | "shader",
popupStyle?, testID?
```

在支持平台且 `glass !== "off"` 时，MUST 基于 `nsh/base` `Menu` 实现，保留其 placement、dismissal、focus、键盘与 ARIA 行为，不得自写菜单键盘逻辑。弹层 MUST 使用 `liquidPopover()` 与 `popupMotion()`/`POPUP_START`/`POPUP_EXIT`；`expand` 为真时 MUST 根据 `placement`/`align` 设置 `transformOrigin`，使弹层从 trigger 一侧缩放/位移展开；`offset` 默认 12。若平台不提供 `transformOrigin` 能力，MUST 保持静止原点而不是伪造 morph。

#### Scenario: 原生菜单展开

- **WHEN** 在 macOS/Android 支持平台打开 `LiquidMenu`
- **THEN** 使用 `nsh/base` `Menu`，弹层为玻璃表面，从 trigger 的对应边展开；键盘、焦点与 Escape 由原生菜单负责

#### Scenario: `expand={false}`

- **WHEN** 消费方传 `expand={false}`
- **THEN** 弹层不设置展开原点，按普通弹层出现，仍保留玻璃表面和原生键盘行为

### Requirement: 不支持平台自动降级到 Solid Glass

当 `liquidTier()` 返回 `"fallback"`，或 `glass === "off"`，或平台为 Windows、Linux/GTK、GPUI、TUI、较旧 iOS/macOS/Android、未选择加入的 web 时：

- `LiquidButton` MUST 返回既有 `Button`，把 `tone` 映射为 `secondary`/`primary`/`destructive`，并保留 label/icon/loading/disabled/selected/accessibility/onPress/style/testID。
- `LiquidMenu` MUST 返回既有 `DropdownMenu`，保留 items/children/open/onOpenChange/placement/align/offset/popupStyle/testID。
- 不得使用 `backdropFilter`、shader 或 Canvas 伪装 Liquid Glass；降级必须明确是 Solid Glass。

#### Scenario: Windows 自动降级

- **WHEN** 在 Windows 渲染 `LiquidButton`/`LiquidMenu`（`glass` 默认 `"auto"`）
- **THEN** 分别渲染 `Button`/`DropdownMenu`，没有 `glassEffect`、没有 shader、没有仿折射；视觉与现有 Solid Glass 一致

#### Scenario: GPUI 强制降级

- **WHEN** 嵌入宿主传 `glass="off"`
- **THEN** 无论 `platform.os` 报告什么，都走 Solid Glass 分支，不绘制系统玻璃或 shader

### Requirement: Web 只在显式选择加入时使用，并有性能边界

`webGlass` 默认 `"off"`。在 web 上：

- `"off"`：Solid Glass 分支。
- `"css"`：`backdropFilter` + Canvas 绘制的 rim/hairline，明确**不做折射**；是诚实的 frost/ rim 变体。
- `"shader"`：仅当 `shadersAvailable()` 为真时使用 `ShaderEffect` 的 `sample_backdrop` 做边缘折射、顶部 specular 与按压 uniform；Canvas 层始终在下作为降级；`onError` 必须丢弃 shader 并保留 Canvas/backdrop。
- shader MUST 只用于按钮/弹层等小面积，不得铺满窗口；web 默认关闭，且不得在 native tier 上读取 `webGlass`。
- 若测量显示移动/滚动时 backdrop 采样不稳定或掉帧，`"shader"` MUST 保持不发布或保持实验状态；v1 至少可用 `"css"`。

#### Scenario: Web 默认 Solid Glass

- **WHEN** web 消费方不传 `webGlass`
- **THEN** 渲染现有 `Button`/`DropdownMenu`，不创建 Shader/Canvas 仿制层

#### Scenario: Web 显式选择

- **WHEN** 传 `webGlass="css"` 或 `"shader"` 且平台/GPU 支持
- **THEN** `"css"` 绘制 blur + Canvas rim，`"shader"` 使用 `ShaderEffect` + Canvas 降级；若 shader 失败则自动回退，不出现空盒

### Requirement: 可访问性、键盘、减少动态与主题

- `LiquidButton` MUST 保持真实 button role；icon-only MUST 要求 `accessibilityLabel`；`loading` MUST 报告 busy；`disabled` MUST 跳过按压；focus ring MUST 使用 outline，不得被玻璃阴影吞掉。
- `LiquidMenu` MUST 保持 `nsh/base` 菜单的键盘、type-ahead、Home/End、Enter、Escape 与焦点返回；不得自写一套。
- 装饰性 Canvas/Shader 层 MUST `pointerEvents: "none"` 且对辅助技术隐藏；文字/图标保持真实可读节点。
- `reduceMotion()` 为真时 MUST 不播放按压缩放/位移动画和弹层展开旅行；`motion()` 的 0 时长仍可用于颜色/透明度落位。
- 颜色 MUST 只用 `token()`；light/dark MUST 跟随 `colorScheme()`；`clear` 材质的对比风险 MUST 在文档中说明，不得声称自适应亮度。

#### Scenario: Icon-only 与键盘

- **WHEN** 渲染 icon-only `LiquidButton` 或打开 `LiquidMenu`
- **THEN** 屏幕阅读器能读到标签；方向键/Enter/Escape 正常工作；focus ring 可见

#### Scenario: 减少动态

- **WHEN** `reduceMotion()` 为真
- **THEN** 按钮不缩放/位移，菜单不播放展开旅行，最终状态立即正确

### Requirement: 公共导出、文档、预览、测试与门禁

`LiquidButton`/`LiquidMenu` MUST 出现在：

- `src/sg/index.ts`；
- `INTEGRATION.md` 的组件清单、平台矩阵与迁移说明；
- `src/preview/manifest.ts` 的 `covers`、`src/preview/specimens/` 的真实渲染器与 `registry.tsx`；
- 至少一个测试文件；
- `locales/*.en.yml` 与 `*.zh-CN.yml` 的相同 key 树（preview 文案）。

`check-kit-coverage` MUST 通过；`check-corners`/`check-motion`/`check-i18n` MUST 覆盖新组件。测试 MUST 覆盖 tier 矩阵、`glassEffect` 字符串、fallback 组件、`webGlass` 默认关闭、reduced motion、light/dark 与 a11y 标签。截图 MUST 覆盖 macOS 27 与 web 的 regular/clear、尺寸、打开菜单、light/dark；Windows/Linux/iOS/Android 仅文档记录。

#### Scenario: 覆盖门禁

- **WHEN** 运行 `node scripts/check-kit-coverage.mjs`
- **THEN** `LiquidButton`/`LiquidMenu` 在 manifest、INTEGRATION 和测试中都有归属，缺失时门禁非零退出

#### Scenario: 证据边界

- **WHEN** 提交视觉证据
- **THEN** macOS 27 与 web 截图标注为实测；Windows/Linux/iOS/Android/GPUI/TUI 不冒充实测
