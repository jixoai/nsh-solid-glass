# runtime-pin 增量

## ADDED Requirements

### Requirement: nsh 0.10 runtime pin

仓库 MUST 以 nsh 0.10.x（当前 `0.10.0 (138a434)`）为验证基线，并在 README/AGENTS/脚本中保持单一 pin 记录；`nsh check` 与 `nsh test` 与 `nsh build` MUST 在 0.10.0 下通过。

#### Scenario: 类型检查与构建绿

- **WHEN** 在仓库根执行 `nsh check`、`nsh test`、`nsh build`
- **THEN** 三条命令均以 0 退出；`Collections.tsx` 的 rich editor 样式使用 0.10 的 `bulletMarker`/`orderedMarker` 而非已移除的 `listMarker`

#### Scenario: pin 文案不陈旧

- **WHEN** 检索 README、AGENTS、`scripts/check-nsh-release.mjs`、`src/shell/AppShell.tsx`、`src/pages/{Overview,Platform,Coverage}.tsx`
- **THEN** 不出现把当前运行时描述为 `0.3.0` 或 `4e95ae5` 的陈旧文案，也不出现陈旧的「35 / 75 exports」子集计数（0.10.0 类型桩约 81 个组件导出，文案以实际为准）；`check-nsh-release.mjs` 默认 pin 指向 0.10.0

### Requirement: 测试非空转

`nsh test` MUST 断言真实应用行为，不得保留模板遗留的「counts taps」空转测试。

#### Scenario: 测试真实失败面

- **WHEN** 把 `App.tsx` 的壳渲染改坏或移除导航项
- **THEN** `App.test.tsx` 失败（测试对当前 UI 内容有真实断言）
