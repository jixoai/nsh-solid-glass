# preview-home 增量

## ADDED Requirements

### Requirement: Components Preview 为默认首页

应用默认路由与首屏 MUST 为 Components Preview；原 Overview 页保留为次级入口；所有页面元数据/导航在中英双语下正确。Preview MUST 覆盖全部公共组件（kit、AI Elements、effects、shells/primitives），支持搜索、分组、主题与语言切换，并在窄宽度下可用。

#### Scenario: 打开站点即组件预览

- **WHEN** 访问根地址（无 `?page=`）
- **THEN** 显示 Components Preview 作为首页，导航高亮该项，可搜索并切换任一组件 specimen；`?page=overview` 仍可访问原 Overview

### Requirement: 组件覆盖门禁

仓库 MUST 提供 `scripts/check-kit-coverage.mjs`（带 `--self-test` 并接入 CI），校验每个公共组件导出同时出现在 `INTEGRATION.md`、Components Preview 目录与测试断言中，缺失即失败。

#### Scenario: 新增导出未进预览

- **WHEN** 新增一个公共组件导出但未加入 Preview 或 INTEGRATION
- **THEN** `node scripts/check-kit-coverage.mjs` 非零退出并指出缺失项
