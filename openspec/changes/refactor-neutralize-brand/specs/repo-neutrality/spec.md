# repo-neutrality 增量

## ADDED Requirements

### Requirement: 仓库零旧品牌耦合

仓库受版本控制的文件 MUST NOT 包含旧产品/品牌的标识（名称、域名、app id、publisher、私有路径、旧页面 id），除非中立性检查脚本自身的模式定义。

#### Scenario: 中立性门禁通过

- **WHEN** 执行 `node scripts/check-neutrality.mjs`
- **THEN** 扫描全部 tracked 文件，0 命中，退出码 0；`nsh.json`、AppShell 品牌、README/AGENTS、样本数据、脚本默认值与历史产物均为中性

#### Scenario: 门禁可失败

- **WHEN** 在任意 tracked 文件中植入旧品牌标识
- **THEN** 检查脚本以非零退出并打印 file:line

### Requirement: 中性身份与 Showcase 屏幕

应用身份 MUST 为中性（`NSH Solid Glass`、`org.nshsolidglass.demo`）；原旧页面目录 MUST 重命名为 `src/pages/showcase/`，页面 id 为 `showcase-*`、分组为 `Showcase`。

#### Scenario: 新身份与导航

- **WHEN** 启动应用或在 web/macOS 查看侧栏与 Showcase 页面
- **THEN** 品牌行为 `Solid Glass`，导航分组为 `Showcase`；从导航可进入 Store 屏幕，支持 URL 路由的宿主（通过 `?page=` / `NSH_SG_PAGE=`）解析 Showcase 页，且测试断言新品牌与导航

### Requirement: 文档与样本内容中性

README、AGENTS、旧 openspec、research、reports、页面文案与样本数据 MUST 使用中性/虚构名称与保留域名（如 `.test`），不得链接私有主机或旧品牌资料。

#### Scenario: 无死链与旧品牌文案

- **WHEN** 审查 README、AGENTS、页面文案与样本数据
- **THEN** 不出现旧品牌域名/链接/产品名；运行说明使用本地命令或中性说明
