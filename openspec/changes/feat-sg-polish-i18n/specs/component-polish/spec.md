# component-polish 增量

## ADDED Requirements

### Requirement: Solid Glass 应用图标

仓库 MUST 提供符合 macOS 图标标准的 1024×1024 PNG 图标（透明画布、824/1024 内缩、连续超椭圆外形、边缘光/内描边/外缘/接触阴影/投影）及全出血变体，并通过 `nsh.json` 的 `icon` 分平台应用；站点品牌 MUST 使用由主题令牌绘制的原生 `GlassMark`，Web 打包产物 MUST 生成 favicon、apple-touch-icon 与 manifest 图标。

#### Scenario: 图标应用到站点与安装包

- **WHEN** 执行 `nsh package --target web` 与 `nsh package --target macos --sign -`
- **THEN** web 产物包含新图标生成的 favicon/manifest 图标，macOS `.app` 的 AppIcon 为新图标，侧栏/工具栏品牌标为 `GlassMark`

### Requirement: Controls 修复

`NumberInput` 与 `OtpInput` 展示 MUST 使用归一化控件原语重新实现（单一字段框、同心圆角步进器、焦点环与过渡；OTP 单元格具备焦点/已填/光标/完成态），`RadioGroup` 行与单选圆环 MUST 正确垂直居中。

#### Scenario: Controls 对齐与交互

- **WHEN** 打开 Controls 页，点击 NumberInput 步进、输入 OTP 并切换 RadioGroup 选项
- **THEN** 控件数值/选区/完成文案更新，焦点环出现并过渡，单选圆环与文本行对齐

### Requirement: 共享动效与同心圆角

`src/sg` MUST 提供对齐上游 solid-glass（150ms ease-out 颜色/阴影、220ms cubic-bezier(0.22,1,0.36,1) float-in、240ms ease-out fade）与 shadcn/ui/tw-animate-css（fade/zoom/slide 200ms、accordion 200ms、sheet 300/500ms）的 motion 令牌/辅助函数，以及 `concentric(outer, inset)` 同心圆角辅助函数。同类控件 MUST 共用一套原语/部件样式，交互组件 MUST 在 hover/press/selected/open 状态具备过渡。

#### Scenario: 组件动画一致

- **WHEN** 悬停/按压/选中按钮、开关、复选、单选、Tab、分段控件、手风琴、弹层
- **THEN** 状态变化以共享时长/缓动过渡，嵌套圆角满足内圆角 = 外圆角 − 内边距，且不重复绘制同类部件样式

### Requirement: 页面级共享元素 BlurIn/BlurOut 过渡

两个公共布局 MUST 在路由切换时默认使用 nsh 0.10+ 页面级共享元素动画（`sharedBounds`/`sharedTransition`）与玻璃面板 BlurIn/BlurOut（opacity + `filter: blur()` + 小幅上下位移），方向在 `fadeInDown`/`fadeOutDown` 与 `fadeInUp`/`fadeOutUp` 间交替；旧页失焦淡出、新页聚焦淡入；滚动位置复位；减少动效设置下不位移/模糊。

#### Scenario: 切换页面

- **WHEN** 在 AppShell 或 NativeShell 中点击导航项切换页面
- **THEN** 页面容器通过 `sharedBounds` 配对并以 240ms 完成模糊聚焦/失焦过渡，方向与上一次切换交替，内容滚动回到顶部

### Requirement: 中英双语 i18n

应用 MUST 使用 `nsh/i18n` 的 `locales/` 提供 `en` 与 `zh-CN` 两种语言；两个布局 MUST 提供语言切换（跟随系统 / English / 简体中文）；导航标题、页面描述、页面可见文案、无障碍标签与示例数据 MUST 通过 `t()` 响应式翻译；`nsh.json` MUST 声明格式化语言。

#### Scenario: 切换语言

- **WHEN** 在 shell 切换到 简体中文 或 English
- **THEN** 导航、页面标题/描述、控件文案与 aria 标签立即更新，无需重载；`nsh test` 使用 `locale: "zh-CN"` 可验证中文页面
