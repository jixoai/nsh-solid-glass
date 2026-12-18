# theme-upstream-pin 增量

## ADDED Requirements

### Requirement: 上游 Solid Glass hash-pin

仓库 MUST 在 `theme/solid-glass.lock.json` 记录上游 `deeplethe/solid-glass` 的 commit、主题源文件路径、blob SHA 与 SHA-256、行数与许可证（MIT）；`theme/solid-glass.json` MUST 与锁定版本一一对应。

#### Scenario: 锁定版本校验通过

- **WHEN** 执行 `node scripts/check-upstream-pin.mjs --check`
- **THEN** 脚本比对锁定 commit 的 `src/solid-glass.css` SHA-256 与 lock 相同，且解析出的 light/dark 自定义属性与 `theme/solid-glass.json` 一致，退出码 0

#### Scenario: 漂移与篡改被拒

- **WHEN** lock 中的 SHA-256 被改动，或上游文件在锁定 commit 下与 lock 不一致
- **THEN** 脚本以非零退出并输出差异摘要（红路径）

### Requirement: 上游更新流程

README/AGENTS MUST 写明上游更新后的处理流程：`--check` 发现漂移 → 查看 token diff → `--update` 刷新 lock 与 `theme/solid-glass.json` → 重新跑构建与测试。

#### Scenario: 文档可执行

- **WHEN** 维护者按文档步骤运行脚本
- **THEN** `--update` 重写 lock 并打印需要人工审查的 token 变化摘要，`--check` 在更新后回到 0
