# ai-parity 增量

## ADDED Requirements

### Requirement: 上游 Solid Glass AI 组件的原生对应

`src/sg` MUST 导出上游 `deeplethe/solid-glass`（`theme/solid-glass.lock.json` 固定提交）自身的 AI/agent 组件对应的原生实现：Bubble/BubbleGroup/BubbleContent/BubbleReactions、Message/MessageGroup/MessageAvatar、Attachment 族与 AttachmentGroup/AttachmentTrigger、Composer 族、Reasoning、StepGroup/StepList/StepRow/OutputBlock、DiffView/DiffStats、AskCard、ContextRing、StatusGlyph/RollingNumber/TurnStatus、TaskNotice/DotLoader、Tag、AgentPanel/PanelRow、Questionnaire 族、Marker/MarkerIcon/MarkerContent。原有 AI Elements 导出 MUST 保持可用。

#### Scenario: 上游尺寸与状态

- **WHEN** 检查任一组件
- **THEN** 其半径、内边距、间距、字号、行高、变体与状态与 `research/solid-glass-ai-parity.md` 记录的上游值一致；仅记录在案的偏差存在

### Requirement: 量化 parity 门禁

仓库 MUST 提供 `scripts/check-ai-parity.mjs`，固定翻译后的上游尺寸与公开导出，支持 `--self-test` 并在 CI 运行；`check-kit-coverage` MUST 覆盖全部新增导出。

#### Scenario: 指标回退

- **WHEN** 修改气泡半径、Composer 内边距、步骤列表间距或任一新增导出
- **THEN** `node scripts/check-ai-parity.mjs` 以非零状态失败并指出文件与指标

### Requirement: 双语文案与主题令牌

新增可见文案 MUST 经页面 `t()` 提供（kit 不导入 i18n）；颜色 MUST 来自 `token()`/材质，不得出现十六进制；圆角 MUST 经 `corners()`/`concentric()`；动效 MUST 来自 `MOTION`。

#### Scenario: 双语与门禁

- **WHEN** 运行 `check-i18n`、`check-corners`、`check-motion` 与 `nsh check`
- **THEN** 全部通过，en/zh-CN 键树一致，无裸文案、无十六进制、无裸过渡字面量
