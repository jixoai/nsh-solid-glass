# brand-icon-asset Specification Delta

## MODIFIED Requirements

### Requirement: 公共层品牌图标 MUST 以代码内联 URI 提供，不得 import 文件资源

`src/sg/brand.tsx` 的 `GlassMark` SHALL 通过 `<Image src={...}>` 渲染来自 `src/sg/assets/icon.ts` 的 `data:image/svg+xml` URI；该 URI 解码后 MUST 与 `assets/icon.svg`（及 `src/sg/assets/icon.svg`）字节一致。`src/sg/**` 的 TS/TSX MUST NOT 通过 import 引用外部资产文件（如 `.svg`/`.png`）。`scripts/check-icon.mjs` SHALL 拒绝任何此类 import，并在自检中证明旧写法会失败。`GlassMark` 的 `size`/`testID` API 与视觉不变。

#### Scenario: 消费方把 submodule 放在 app root 外

- **WHEN** 消费方将本仓作为 submodule 放在 app root 之外（例如 app root 为 `web/`，submodule 位于 `third_party/nsh-solid-glass`），并导入公共层渲染 `GlassMark`
- **THEN** `nsh check` / `nsh test` / `nsh build` 通过，不再出现 “is outside the app's directory”

#### Scenario: 图标资源漂移可红

- **WHEN** `src/sg/assets/icon.ts` 的内联 URI 与 `assets/icon.svg` 不一致，或 `brand.tsx` 重新 import `.svg` 文件
- **THEN** `node scripts/check-icon.mjs` 以非零退出并指出漂移/禁止的 import
