# Tasks: native glass (progressive blur + continuous corners)

Refs #2. Owner: implementer subagent in a worktree; independent reviewer before merge. Depends on `fix-baseline-nsh-010`
for a green `nsh check`/`nsh test`/`nsh build` baseline.

## Slice 1 — progressive blur (owner: implementer)

- [ ] 1.1 Rewrite `src/sg/progressive-blur.tsx`: native stack of full-region layers with `backdropFilter: blur(r)` (r doubling toward the strong edge) and `maskImage` linear gradient ramps; keep `ProgressiveBlur` component API and `rows` accessor pattern. Remove `band` / `steps` modes and fork-patch comments.
- [ ] 1.2 Support directions `top` / `bottom` / `left` / `right` (and vignette if still useful, using supported simple `radial-gradient` forms) + edge depth; no unsupported gradient syntax.
- [ ] 1.3 Define the no-backdrop platform fallback path (e.g. `opaqueFallback` using a fading `backgroundImage` tint, per nsh docs) and document where it applies (Linux/GPUI); do not pretend masked blur works there.
- [ ] Acceptance: `nsh build` green; web screenshot of the ProgressiveBlur page shows a smooth ramp with no hard band seams.

## Slice 2 — continuous corners (owner: implementer)

- [ ] 2.1 Add `borderCurve: "continuous"` to `pane`, `panel`, `popover`, `control`, `field`, `primary` and other rounded Solid Glass materials in `src/sg/materials.ts`; keep `R.pill` pills as pills; centralise via helper if cleaner.
- [ ] 2.2 Ensure no page text hard-codes a contradictory radius; update `Layout.tsx` / `Platform.tsx` copy that says Windows/Linux do not draw continuous corners (verify against nsh 0.10 docs & types: iOS/Android/macOS/Linux + Chromium web).
- [ ] Acceptance: `nsh check` green; web/macOS screenshots show continuous corners on large panes.

## Slice 3 — page + docs + archive (owner: implementer)

- [ ] 3.1 Update `src/pages/ProgressiveBlur.tsx`: controls (layers / max blur / direction), specimen + header/dock scenarios using the rewritten component; copy reflects native masked blur on macOS/web/iOS.
- [ ] 3.2 Update `src/pages/Layout.tsx` usages and `README.md`/`AGENTS.md` platform facts (remove "macOS needs fork patches" narrative; note `maskImage` now drawn natively).
- [ ] 3.3 Archive old research: move `research/macos-mask-image`, `research/macos-ci-backdrop`, `research/corner-shape` under `research/archive/`; add `research/README.md` explaining supersession and that no fork patch is required; ensure `nsh test` no longer discovers the probe.
- [ ] Acceptance: `nsh check`, `nsh test`, `nsh build` exit 0; evidence screenshots saved.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [ ] A 安全红队 / 边界：无新网络/权限/密钥；归档脚本不引入构建入口；无遗留进程；由独立子代理复核。
- [ ] B 功能与链路红队：核对 nsh 0.10 文档与实现一致性（layer 顺序/遮罩方向/半径），验证 `build`/`check`/`test` 与 web 页面交互，红路径：关闭某层或反向遮罩应可见差异；由独立 reviewer 子代理复核。
- [ ] C 视觉与设备红队：web + macOS 截图成对（明暗），检查接缝、边缘透明度、圆角曲率；由独立 vision 子代理复核。

## Evidence

- `.agents/reports/2026-12-18-native-glass/`（web/macOS 截图、`nsh` 输出、归档前后 `research/` 清单）
