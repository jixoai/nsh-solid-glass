# Tasks: ComponentsPreview standalone panel

Refs #3. Owner: implementer subagent in a worktree; independent reviewer before merge. Depends on `fix-baseline-nsh-010`
baseline. Shares `src/pages/registry.ts` with `feat-native-window-layout` — serialise integration or coordinate entry.

Ordering: rebase on `fix-baseline-nsh-010` before starting; this slice and `feat-native-glass` touch disjoint files;
`feat-native-window-layout` rebases after both (shared `src/pages/registry.ts`).

## Slice 1 — preview core (owner: implementer)

- 文件: `src/preview/**`（manifest / registry / helpers / ComponentsPreviewPanel）
- 验收命令: `nsh check`、web 渲染
- 证据: `.agents/reports/2026-12-18-components-preview/s1/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 1.1 Create `src/preview/manifest.ts`: typed entries (`id`, `name`, `category`, `variants`, `states`, `support`, `source`), with at least Button, Badge, Switch, Checkbox, Input, Select, Popover/Dialog (document nsh 0.10 export availability; list unsupported/unavailable ones honestly).
- [x] 1.2 Create `src/preview/registry.tsx` (or similar): live renderers built from `nsh/base` + `src/sg/ui.tsx` + `src/sg/materials.ts`; states (default/hover/focus/disabled/loading/empty/error where meaningful) and variants driven by manifest; no hard-coded hex, Lucide icons only.
- [x] 1.3 Create `src/preview/ComponentsPreviewPanel.tsx`: standalone panel UI — searchable entry picker, variant picker, state picker, light/dark toggle, live specimen canvas, metadata readout; designed in Solid Glass surfaces (panel/card/controls) and responsive at narrow widths.
- [x] 1.4 Pure helpers for filtering/resolving entries and states (exported for tests); theme switch uses nsh `setColorScheme` / `colorScheme`.
- [x] Acceptance: `nsh check` green; panel renders on web.

## Slice 2 — entry + boundary (owner: implementer)

- 文件: `src/preview/README.md`, `src/preview/*.test.ts(x)`, `src/pages/ComponentsPreview.tsx`, `src/pages/registry.ts`
- 验收命令: `nsh test`、`nsh build`、边界 grep
- 证据: `.agents/reports/2026-12-18-components-preview/s2/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 2.1 Add `src/pages/ComponentsPreview.tsx` page wrapper and register it in `src/pages/registry.ts` (group appropriate; web/native URL route `?page=preview` works via the router fix; native hosts also accept `NSH_SG_PAGE=preview`). Keep `ComponentsPreviewPanel` importable standalone.
- [x] 2.2 Add tests `src/preview/*.test.ts(x)` under `nsh test`: manifest ids unique, each entry has ≥1 variant/state, support/state resolution, filter query; a red path (unknown id → fallback/empty) fails if broken.
- [x] 2.3 Verify boundary: `src/sg/**` and `src/shell/**` have no imports of `src/preview/**`; no reference-kit imports; document in `src/preview/README.md`.
- [x] Acceptance: `nsh test` green; `nsh build` green; grep boundary check.

## Slice 3 — visual fit + evidence (owner: implementer)

- 文件: `src/preview/**`（样式打磨）
- 验收命令: web + macOS 截图（明暗、窄窗）
- 证据: `.agents/reports/2026-12-18-components-preview/s3/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 3.1 Polish the panel to match Solid Glass: three thicknesses, selected state, focus/hover, typographic roles; light/dark screenshots.
- [x] 3.2 Capture web + macOS screenshots (panel default, another entry, light/dark, narrow width) into `.agents/reports/2026-12-18-components-preview/`.
- [x] Acceptance: screenshots reviewed by independent vision subagent.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [x] A 安全红队 / 边界：无数据外泄/网络请求、无越界依赖（生产不依赖 preview）、无密钥/私有数据、无遗留进程。
- [x] B 功能与链路红队：从导航和深链进入面板、切换组件/变体/状态/主题均真实生效（live 交互验证），测试真实失败面，`check`/`test`/`build` 绿。
- [x] C 视觉与设备红队：web + macOS 明暗截图，窄窗不破版、材质与 gallery 一致、无硬编码色；由独立 vision 子代理复核。

## Evidence

- `.agents/reports/2026-12-18-components-preview/`（截图、测试输出、边界 grep、head 绑定）
