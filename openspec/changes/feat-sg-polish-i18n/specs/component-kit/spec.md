# component-kit 增量

## ADDED Requirements

### Requirement: Solid Glass 公共组件库覆盖基础控件

`src/sg/index.ts` MUST 导出 Solid Glass 样式的基础控件：Button/IconButton/Link、Badge、Card 家族、Input/Textarea/Label/FormField、Checkbox/Switch/RadioGroup、Select/Combobox、Separator、Skeleton、Spinner、Kbd、Avatar/AvatarGroup、Alert、Toast、Tooltip、Progress、Tabs/Segmented、Accordion/Collapsible、Breadcrumb、Pagination、Table、Empty、NumberInput/OtpInput/Slider。

#### Scenario: 消费方使用基础控件

- **WHEN** 消费方从 `src/sg/index.ts` 导入组件并使用主题令牌
- **THEN** 组件呈现 Solid Glass 材质、连续超椭圆圆角、同心圆角与共享动效，并在 macOS 与 web 上可交互；每个导出组件在演示站有 live specimen

### Requirement: Solid Glass 公共组件库覆盖通用复合与动效控件

`src/sg/index.ts` MUST 导出通用复合控件 Popover、Dialog、AlertDialog/ConfirmDialog、DropdownMenu、ContextMenu、Sheet、HoverCard、Command、ToastStack，以及通用动效组件 NumberFlow、BlurReveal、FluidHighlight、MorphSwitch。消费方 MUST 只需维护带自身业务语义的 composites。

#### Scenario: 消费方使用复合控件

- **WHEN** 消费方使用弹层、菜单、对话框或动效组件
- **THEN** 它们使用 popupMotion/shared 动效与 Solid Glass 表面，无需消费方自行重绘；并在演示站有 live specimen

### Requirement: 量化验收门禁

仓库 MUST 提供可执行的 lint 门禁并接入 CI：`scripts/check-icon.mjs`、`scripts/check-motion.mjs`、扩展后的 `scripts/check-corners.mjs`、`scripts/check-i18n.mjs`。每个脚本 MUST 支持 `--self-test`。

#### Scenario: 违反约束被门禁拦截

- **WHEN** 新增裸过渡时长、不满足内圆角 = 外圆角 − 内边距的嵌套圆角、未翻译的可见文案，或图标尺寸/内缩不符
- **THEN** 对应门禁非零退出并给出 file:line，CI 失败
