# components-preview 增量

## ADDED Requirements

### Requirement: 独立 ComponentsPreview 面板

仓库 MUST 提供不依赖参考套件的 ComponentsPreview 面板与独立入口，能按组件、变体、状态、明暗主题展示真实的 nsh/base 组件。

#### Scenario: 独立入口可进入

- **WHEN** 用户从导航点击 Preview 页，或打开 `?page=preview`（web/native URL 路由），或在原生宿主以 `NSH_SG_PAGE=preview` 启动（web 无 `process.env`）
- **THEN** 显示 ComponentsPreviewPanel，列出 manifest 中的真实组件条目并渲染 live 组件

#### Scenario: 状态与变体切换

- **WHEN** 用户切换组件、变体、状态或明暗主题
- **THEN** 场景区实时重渲染对应变体/状态，主题随 `setColorScheme` 切换；未知条目回退到有效默认或显式空态

### Requirement: 依赖边界

预览包 MUST 只读引用生产组件与 `src/sg/**` 材料，生产代码（`src/sg/**`、`src/shell/**`）MUST NOT 依赖 `src/preview/**`（页面注册表的路由 entry 除外）。

#### Scenario: 边界检查

- **WHEN** 检索 `src/sg`、`src/shell` 的 import
- **THEN** 没有任何 `preview` 导入；`src/preview` 不导入参考套件路径或令牌

### Requirement: manifest 与测试

manifest MUST 带类型且条目 id 唯一、每个条目至少一个变体与状态；选择/筛选/状态解析 MUST 有 `nsh test` 覆盖（含负向用例）。

#### Scenario: 测试真实失败

- **WHEN** 破坏 manifest（重复 id 或移除全部状态）或破坏过滤函数
- **THEN** 对应测试失败
