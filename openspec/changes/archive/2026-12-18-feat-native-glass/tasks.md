# Tasks: native glass (progressive blur + continuous corners)

Refs #2. Owner: implementer subagent in a worktree; independent reviewer before merge. Depends on `fix-baseline-nsh-010`
for a green `nsh check`/`nsh test`/`nsh build` baseline.

Ordering: rebase on `fix-baseline-nsh-010` before editing shared files (`README.md`, `AGENTS.md`,
`src/pages/Platform.tsx`, `src/pages/Layout.tsx`, `research/**`). `feat-native-window-layout` rebases on this change.

## Slice 1 — progressive blur (owner: implementer)

- 文件: `src/sg/progressive-blur.tsx`, `src/pages/ProgressiveBlur.tsx`（证明性更新）
- 验收命令: `nsh build`、web 截图
- 证据: `.agents/reports/2026-12-18-native-glass/s1/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 1.1 Rewrite `src/sg/progressive-blur.tsx`: native stack of full-region layers with `backdropFilter: blur(r)` (r doubling toward the strong edge) and `maskImage` linear gradient ramps; keep `ProgressiveBlur` component API and `rows` accessor pattern. Remove `band` / `steps` modes and fork-patch comments.
- [x] 1.2 Support directions `top` / `bottom` / `left` / `right` (and vignette if still useful, using supported simple `radial-gradient` forms) + edge depth; no unsupported gradient syntax.
- [x] 1.3 Define the no-backdrop platform fallback path (e.g. `opaqueFallback` using a fading `backgroundImage` tint, per nsh docs) and document where it applies (Linux/GPUI); do not pretend masked blur works there.
- [x] Acceptance: `nsh build` green; web screenshot of the ProgressiveBlur page shows a smooth ramp with no hard band seams.

## Slice 2 — continuous corners (owner: implementer)

- 文件: `src/sg/materials.ts`, `src/pages/Platform.tsx`
- 验收命令: `nsh check`、web/macOS 截图
- 证据: `.agents/reports/2026-12-18-native-glass/s2/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 2.1 Add `borderCurve: "continuous"` to `pane`, `panel`, `popover`, `control`, `field`, `primary` and other rounded Solid Glass materials in `src/sg/materials.ts`; keep `R.pill` pills as pills; centralise via helper if cleaner.
- [x] 2.2 Keep platform corner facts accurate: continuous corners on iOS, Android, macOS, Linux and web where the browser has CSS `corner-shape` (Chromium); **Windows and GPUI draw circular corners of the same radius** (keep the existing Windows note in `Platform.tsx:8`). Update `Layout.tsx`/`Platform.tsx` copy that wrongly says macOS/Linux lack continuous corners; do not remove the true Windows note.
- [x] Acceptance: `nsh check` green; web/macOS screenshots show continuous corners on large panes.

## Slice 3 — page + docs + archive (owner: implementer)

- 文件: `src/pages/ProgressiveBlur.tsx`, `src/pages/Layout.tsx`, `README.md`, `AGENTS.md`, `research/**`
- 验收命令: `nsh check`、`nsh test`、`nsh build`
- 证据: `.agents/reports/2026-12-18-native-glass/s3/`（归档前后清单、截图）（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 3.1 Update `src/pages/ProgressiveBlur.tsx`: controls (layers / max blur / direction), specimen + header/dock scenarios using the rewritten component; copy reflects native masked blur on macOS/web/iOS.
- [x] 3.2 Update `src/pages/Layout.tsx` usages and `README.md`/`AGENTS.md` platform facts (remove the "macOS needs fork patches" narrative and `README.md:67` "ship with the fork patches" row; note `maskImage` now drawn natively).
- [x] 3.3 Archive old research: move `research/macos-mask-image`, `research/macos-ci-backdrop`, `research/corner-shape` under `research/archive/` (including the probe's own `nsh.json`/`App.tsx` so it is no longer a build/test app entry); add `research/README.md` with a table mapping each archived patch/probe to the superseding nsh 0.10 feature (masked backdropFilter, `borderCurve: "continuous"`, system window backdrop) and stating no fork patch is required.
- [x] Acceptance: `nsh check`, `nsh test`, `nsh build` exit 0; evidence screenshots saved.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [x] A 安全红队 / 边界：无新网络/权限/密钥；归档脚本不引入构建入口；无遗留进程；由独立子代理复核。
- [x] B 功能与链路红队：核对 nsh 0.10 文档与实现一致性（layer 顺序/遮罩方向/半径），验证 `build`/`check`/`test` 与 web 页面交互，红路径：关闭某层或反向遮罩应可见差异；由独立 reviewer 子代理复核。
- [x] C 视觉与设备红队：web + macOS 截图成对（明暗），检查接缝、边缘透明度、圆角曲率；由独立 vision 子代理复核。

## Evidence

- `.agents/reports/2026-12-18-native-glass/`（web/macOS 截图、`nsh` 输出、归档前后 `research/` 清单）
