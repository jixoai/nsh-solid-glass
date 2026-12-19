# ai-elements 增量

## ADDED Requirements

### Requirement: 原生 AI Elements 组件族

`src/sg` MUST 导出原生 Solid Glass 的 AI Elements 组件族，覆盖 base（Bubble/Message/MessageScroller/Attachment/InputGroup/CodeBlock/Trace/Marker 及子部件）与 patterns（Chat/PromptInput/Reasoning/Tool/ChainOfThought/Plan/Task/Queue/Sources/InlineCitation/Context/ModelSelector/Confirmation/Checkpoint/Suggestion/StackTrace/Subagent/Terminal/TestResults/FileTree），全部经主题令牌、材质、连续/同心圆角与共享动效实现，不依赖 React/Motion/DOM 组件库。

#### Scenario: 流式对话与 Agent 步骤

- **WHEN** 在 AI Assistant 页发送消息，agent 依次展示 reasoning、tool、confirmation、plan/task、sources 与最终回复
- **THEN** 消息滚动跟随用户位置，reasoning/tool/trace 可展开并显示 running/error/done 状态，确认可批准/拒绝，sources 与 inline citation 可打开，全部文案随语言切换

### Requirement: 脚本化演示与测试

演示 MUST 提供可交互的 AI Assistant 页面（en/zh-CN、明暗主题），并通过 headless 测试覆盖发送、确认/拒绝、展开与选择等关键行为。

#### Scenario: 无模型依赖的演示

- **WHEN** 运行 `nsh test` 与浏览器打开 `?page=ai`
- **THEN** 无需网络/模型即可脚本化流式演示并断言交互，无未翻译回退
