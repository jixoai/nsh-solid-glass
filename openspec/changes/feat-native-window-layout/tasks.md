# Tasks: full-platform layout and native window chrome

Refs #4. Owner: implementer subagent in a worktree; independent reviewer before merge. Depends on `fix-baseline-nsh-010`
and `feat-native-glass` (progressive blur + continuous corners). Coordinates `src/pages/registry.ts` with
`feat-components-preview-panel` (serialise merge).

Ordering: rebase on `fix-baseline-nsh-010`, `feat-native-glass` (materials + progressive blur) and
`feat-components-preview-panel` (shared `src/pages/registry.ts`) before editing shared files.

## Slice 1 — platform truth + nsh.json window (owner: implementer)

- 文件: `research/platform-matrix-0.10.md`, `nsh.json`, `README.md`, `AGENTS.md`
- 验收命令: `nsh check`、`nsh build`
- 证据: `.agents/reports/2026-12-18-native-window-layout/s1/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [ ] 1.1 Produce `research/platform-matrix-0.10.md` (one row per platform: macOS/Windows/Linux/iOS/Android/web + GPUI/TUI embed notes; columns: backdrop blur, corners, window chrome, safe areas, fallback) with a doc (`website/docs/*.md`) or `.nsh/types` citation per cell, verified against the installed 0.10.0 stubs.
- [ ] 1.2 Update `nsh.json` with the documented `window` object, e.g. `"window": { "title": "…", "defaultSize": { "width": 1440, "height": 900 }, "minSize": { "width": 720, "height": 560 }, "titleBar": { "style": "hidden", "height": 44 } }` (plus `transparent`/`backdrop` only if the schema and window capability allow; verify with `nsh build`/`nsh run` and drop what fails). Keep `appearance` consistent.
- [ ] 1.3 Update README/AGENTS platform scope from "macOS/Windows/web only" to all nsh platforms with per-platform notes.
- [ ] Acceptance: `nsh check` green; `nsh.json` accepted by `nsh build`.

## Slice 2 — AppShell native window (owner: implementer)

- 文件: `src/shell/AppShell.tsx`, `src/sg/*`（如抽出窗口/断点 helper）
- 验收命令: `nsh check`、`nsh test`、`nsh build`、web + macOS 截图
- 证据: `.agents/reports/2026-12-18-native-window-layout/s2/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [ ] 2.1 AppShell: use the native `<TitleBar>` component from `nsh/base` (it already handles height, drag, system-control padding incl. full screen, and clickable children; verify against `.nsh/types/nsh/base.d.ts:5802`). Use `nsh/desktop` `titleBar()` only for manual insets outside the bar; do not hand-roll `windowDrag` unless `<TitleBar>` cannot cover the case. `<TitleBar>` MUST span the full window width as the top row (or the rail top reserves `titleBar().height` and `titleBar().left`) so macOS traffic lights never land on the rail's brand block. On non-desktop platforms (where `titleBar()` is all zeros) use the app's own bar height + `safeAreaInsets().top`.
- [ ] 2.2 Apply system window backdrop/material where available (`macos`/`windows`/`ios` host props, transparent window support in nsh.json/host); keep web/Linux opaque fallback readable in light/dark.
- [ ] 2.3 Safe areas + responsive: use `safeAreaInsets()` / `env()` and `windowSize()` / `horizontalSizeClass` (compact below 600pt; nsh 0.10 has no CSS breakpoint API) so narrow windows collapse the rail (compact rail / drawer) and preserve primary task; no horizontal overflow; scroll only content region.
- [ ] 2.4 Use native progressive blur (from `feat-native-glass`) for scrolling-under header/dock; verified on web + macOS.
- [ ] Acceptance: web 1440 + narrow, macOS 1440 + narrow screenshots; no broken layout; `nsh check`/`test`/`build` green.

## Slice 3 — Layout page rebuild (owner: implementer)

- 文件: `src/pages/Layout.tsx`, `src/pages/Platform.tsx`, `src/pages/Coverage.tsx`, 相关测试
- 验收命令: `nsh check`、`nsh test`、`nsh build`、web + macOS 截图
- 证据: `.agents/reports/2026-12-18-native-window-layout/s3/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [ ] 3.1 Rebuild `src/pages/Layout.tsx`: title bar/safe-area demo, ResizablePanelGroup with min sizes and persisted/visible sizes, DockArea, scroll regions with glass header/dock, responsive behavior readout, platform matrix with fallback notes.
- [ ] 3.2 Update `src/pages/Platform.tsx` and `src/pages/Coverage.tsx` for the new platform truth (all platforms, native masked blur, continuous corners, window chrome); remove out-of-scope claims.
- [ ] 3.3 Add tests where logic is testable (e.g. breakpoint helper / panel size clamping) via `nsh test`.
- [ ] Acceptance: Layout/Platform pages render on web + macOS; evidence screenshots; `nsh test` green.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [ ] A 安全红队 / 边界：无新增敏感能力/网络/密钥；窗口设置不越权；无遗留 daemon/window host 进程（按 pid 验证）。
- [ ] B 功能与链路红队：真实窗口交互（拖拽标题栏、系统按钮区避让、缩放面板、窄窗折叠、滚动遮挡）逐项验证；platform 矩阵与代码/文档一致；红路径：用普通 View 替换 `<TitleBar>` 后 traffic lights 应遮挡内容（验证断言非恒真）。
- [ ] C 视觉与设备红队：web + macOS 明暗、1440 + 窄窗截图；检查标题栏/安全区/材质/模糊/圆角；由独立 vision 子代理复核。

## Evidence

- `.agents/reports/2026-12-18-native-window-layout/`（web/macOS 截图、平台矩阵、命令输出、进程回收证据）
