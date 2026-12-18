# sg-public-entry 增量

## ADDED Requirements

### Requirement: 公共层单一入口

仓库 MUST 提供 `src/sg/index.ts` 作为唯一公共入口，导出 ui primitives、materials、Icon、progressive-blur 与 window helpers，并有测试断言导出存在；`src/pages/**` 与 `src/shell/**` MUST 标注为 demo 专用。

#### Scenario: 消费方从 barrel 导入

- **WHEN** 消费方 import `src/sg/index`
- **THEN** 所需 primitives/materials/Icon/progressive-blur/window 符号均可解析且类型检查通过；requested public symbol test 通过

### Requirement: 接入契约文档与 tag

仓库 MUST 提供 `INTEGRATION.md` 描述 submodule 消费、pin/tag、theme 配置与品牌覆盖、平台/TUI 降级、迁移顺序；合并后 MUST 打 `sg-v1.0.0` tag 供消费方 pin。

#### Scenario: 契约可执行

- **WHEN** 消费方按 INTEGRATION.md 接入
- **THEN** 文档中的 import 路径、theme 配置、tag/pin 与全平台/ TUI 限制均与仓库现状一致（与 issue #17 对齐）

### Requirement: 圆角门禁与整洁性

`check-corners.mjs` MUST 覆盖模板/条件/跨行类字符串、per-corner 半径与注释干扰，并保持合法 `corners()` 写法通过；`corners()` 旁 MUST 不重复硬编码 `borderCurve`。

#### Scenario: 红绿路径

- **WHEN** 运行 `node scripts/check-corners.mjs [--self-test]`
- **THEN** 干净代码退出 0；植入未带 `corner-squircle` 的模板/条件类或裸/分角圆角时非零退出并给出 file:line；文档如实说明 web fit-rule/pill 回退
