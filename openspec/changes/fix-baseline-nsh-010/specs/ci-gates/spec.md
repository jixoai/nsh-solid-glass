# ci-gates 增量

## ADDED Requirements

### Requirement: 最小 CI 门禁

仓库 MUST 提供 `.github/workflows/ci.yml`，在 PR 与 main push 上运行 nsh check、nsh test、nsh build 与上游 pin 检查，任一失败即使 workflow 失败。

#### Scenario: 门禁命令与本地一致

- **WHEN** 读取 workflow 文件并在本地依次执行其中命令
- **THEN** 命令集合覆盖 `nsh check`、`nsh test`、`nsh build`、`node scripts/check-upstream-pin.mjs --check`，且在 0.10.0 下全部通过

#### Scenario: 安装步骤锁定 0.10.0

- **WHEN** CI 安装 nsh CLI
- **THEN** 使用 `native-shell/setup-nsh@v1` 并锁定精确版本 `0.10.0`（非 floating latest / 非浮动 `0.10` 系列）
