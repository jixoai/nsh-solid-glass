# sidebar-progressive-blur 增量

## ADDED Requirements

### Requirement: 侧栏默认在内容溢出/滚动时启用渐进模糊

`AppShell` 与 `NativeShell` MUST 新增：

```ts
sidebarBlur?: "auto" | "always" | "off";  // 默认 "auto"
sidebarBlurHeight?: number;               // 默认 18
sidebarBlurMode?: PBMode;                 // 默认 nativeMode()
```

`"auto"` MUST 测量侧栏滚动视口与导航内容的实际高度：当内容高度 ≤ 视口高度 + 1 pt 时，不得挂载任何 ramp，也不得保留不可见的遮罩层；当内容溢出时，MUST 在滚动区域的上/下边缘按滚动位置挂载 `ProgressiveBlur` ramp。

#### Scenario: 内容不足时不模糊

- **WHEN** 侧栏只有少量导航项、内容高度不超过视口
- **THEN** 顶部和底部 ramp 都不存在；没有额外的 backdropFilter 开销

#### Scenario: 溢出且位于顶部

- **WHEN** 导航内容溢出且滚动偏移接近 0
- **THEN** 只显示底部 ramp；顶部不显示

#### Scenario: 溢出处在中部/末尾

- **WHEN** 内容溢出且已向下滚动
- **THEN** 顶部和底部 ramp 同时显示；到达末尾后只显示顶部 ramp

### Requirement: 顶部/底部 ramp 使用既有渐进模糊配方

ramp MUST 复用 `src/sg/progressive-blur.tsx` 的 `buildRows`/`ProgressiveBlur`：

- 默认 3 层（与收敛后的 dock / 移动端 ramp 一致，3 层），`maxBlur` 与 `sidebarBlurHeight` 由布局常量决定；层数、方向和可见性进入 `<Each>` 的 identity，避免切换时残留 style key。
- ramp 只绘制 `backdropFilter` + `maskImage`，不得添加 app 背景填充、渐变遮罩色或额外圆角面。
- 每层 `pointerEvents: "none"`，不得拦截导航点击/滚动/键盘。
- 滚动状态用 `onScroll` 的 `offset`、`contentSize`、`size` 更新；视口/内容用 `onLayout` 测量；1 pt 滞回避免临界抖动。

#### Scenario: 遮罩层不拦截输入

- **WHEN** ramp 显示在侧栏上
- **THEN** 点击、滚轮、触摸和键盘焦点仍落到下面的导航行

#### Scenario: 内容变化

- **WHEN** 导航项增删或窗口尺寸改变导致内容高度变化
- **THEN** 溢出判断重新执行；内容变短时 ramp 自动卸载

### Requirement: 保留原生侧栏材料

在 macOS/Windows/iOS 的系统材料侧栏上：

- ramp MUST 只叠加 masked backdrop blur，不得覆盖 `backgroundColor`、token 填充或系统材料；
- docked rail/sidebar MUST 继续使用 `behindWindow`，drawer MUST 继续使用 `withinWindow`；
- iOS MUST 继续把 `backdropMaterial` 与正的 `backdropFilter` 半径配对。

在 web/Windows 无系统材料时，ramp 使用 CSS `backdropFilter` + `maskImage`；在 Linux/GTK、GPUI、TUI 无 backdrop 时，MUST 使用 `fallbackRows` 的不透明 tint，并传入与侧栏填充一致的 tint（GPUI 还需显式 `sidebarBlurMode: "fallback"`，因为 `platform` 只报告宿主 OS）。

#### Scenario: macOS 原生材料不被覆盖

- **WHEN** 在 macOS 系统材料侧栏上启用自动 ramp
- **THEN** 侧栏仍显示 `NSVisualEffectView` 材料，ramp 只在上下边缘模糊滚动内容，没有 app 填充

#### Scenario: Linux/GPUI 降级

- **WHEN** 在 Linux/GTK 或 GPUI 渲染侧栏 ramp
- **THEN** 使用不透明 tint 渐变而不是假 blur；GPUI 通过 `sidebarBlurMode="fallback"` 选择

### Requirement: 按需启用与显式关闭

- `"auto"` 是默认：只有溢出/滚动需求时才显示 ramp。
- `"always"`：只要侧栏有内容就同时显示上下 ramp，不要求溢出或滚动位置；供演示或特定品牌场景使用。
- `"off"`：不挂载 ramp，也不执行溢出测量订阅；不得留下不可见层或计时器。
- `sidebarBlurHeight` 必须限制在合理范围（例如 8–48 pt），非有限值回落到默认 18；`sidebarBlurMode` 只接受 `"blur"`/`"fallback"`。

#### Scenario: 显式关闭

- **WHEN** 消费方传 `sidebarBlur="off"`
- **THEN** 即使导航溢出也没有 ramp，且没有测量/滚动订阅的额外工作

#### Scenario: 强制显示

- **WHEN** 消费方传 `sidebarBlur="always"` 且侧栏内容很短
- **THEN** 上下 ramp 同时显示，用于视觉一致性；这不影响滚动能力

### Requirement: 减少动态与性能

- ramp 是静态视觉，不得添加过渡动画；`reduceMotion()` 为真时仍可绘制静态 ramp，但层数不得超过 3，且不得启动任何计时器/rAF。
- 默认只在可见的 top/bottom 边缘各挂载一个 ramp；隐藏方向不得保留运行中的 blur 层。
- 隐藏的侧栏（collapsed、drawer 关闭、mobile 无侧栏）不得测量或挂载 ramp。
- 侧栏宽度/模式切换（full/compact/drawer/mobile）时必须清理旧的 ramp；卸载时释放滚动/布局订阅。

#### Scenario: 减少动态

- **WHEN** `reduceMotion()` 为真且侧栏溢出
- **THEN** ramp 仍显示为静态模糊，但没有过渡动画、计时器或 rAF

#### Scenario: 侧栏收起

- **WHEN** `NativeShell` 收起侧栏或 `AppShell` 进入 drawer/compact 且 rail 不在布局中
- **THEN** 不挂载 ramp，不保留后台测量

### Requirement: 公共 API、文档、预览、测试与门禁

`SidebarBlur`、`sidebarBlur`、`sidebarBlurHeight`、`sidebarBlurMode` 与纯函数 `sidebarRampFor()` MUST 从 `src/sg/index.ts` 导出（`sidebarRampFor` 可从 `window.ts` 或 `progressive-blur.tsx` 导出），并出现在 `INTEGRATION.md` 的平台/布局说明中。

预览 MUST 为两个 shell 增加侧栏 `short`/`long`/`auto`/`off` 状态；测试 MUST 覆盖：

- 内容不足 → 0 ramp；
- 溢出 + 顶部 → 仅 bottom；
- 溢出 + 中部 → top + bottom；
- 溢出 + 末尾 → 仅 top；
- `always`/`off`；
- `fallback` 模式的不透明 tint；
- light/dark；
- 收起/抽屉/移动端不挂载；
- 1 pt 滞回。

`check-corners`、`check-motion`、`check-i18n`、`check-kit-coverage`（若新增 preview 文案/导出）MUST 通过；截图 MUST 覆盖 macOS 与 web 的 short/long、auto/off、light/dark、drawer，以及 Linux/GPUI 的 fallback（文档记录，不冒充实测）。

#### Scenario: 自动状态可测试

- **WHEN** 对 `sidebarRampFor()` 传入短内容、顶部、中部、末尾和 1 pt 边界
- **THEN** 返回的 `{ top, bottom }` 与上述规则一致，且不需要挂载渲染器

#### Scenario: 证据边界

- **WHEN** 提交侧栏 ramp 截图
- **THEN** macOS/web 标注为实测，Linux/GPUI/TUI 仅文档记录
