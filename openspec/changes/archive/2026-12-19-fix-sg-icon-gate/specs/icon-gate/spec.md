# icon-gate Specification Delta

## MODIFIED Requirements

### Requirement: 图标门禁 MUST 拒绝所有形式的资产文件 import 并校验内联导出

`src/sg/**` 的 TS/TSX MUST NOT 以任何形式 import 资产文件（静态/动态 import、`export … from`、query/hash 后缀、大小写扩展名、非行首、注释/空白间隔）；`scripts/check-icon.mjs` SHALL 检出这些形式且在注释/字符串上不误报；`src/sg/assets/icon.ts` MUST 导出 `BRAND_ICON_SRC` 且其解码字节与 `assets/icon.svg` 一致；`--self-test` MUST 覆盖每个绕过形态并证明其可失败。CI SHALL 运行 `gen-icon-data.mjs --check`。

#### Scenario: 旧写法与绕过形态必须失败

- **WHEN** `brand.tsx` 重新 import `.svg`，或任一 `src/sg/**` 文件使用动态 import / `export *` / `?raw` / 大写扩展名 / 非行首 / 注释间隔的资产 import，或 `icon.ts` 不再导出 `BRAND_ICON_SRC`
- **THEN** `node scripts/check-icon.mjs` 非零退出并指出具体文件与规则

#### Scenario: 合规代码干净通过

- **WHEN** 公共层只从 `./assets/icon` TS 模块导入常量并渲染 `<Image src={BRAND_ICON_SRC}>`
- **THEN** `check-icon.mjs`、`--self-test`、`gen-icon-data.mjs --check` 均 exit 0
