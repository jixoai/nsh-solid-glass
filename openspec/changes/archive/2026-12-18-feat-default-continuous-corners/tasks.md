# Tasks: superellipse corners by default everywhere

Refs #15. Owner: implementer subagent in a dedicated worktree; independent reviewer before merge.

## Slice 1 — helper + materials + shell/pages/preview sweep

- 文件: `src/sg/materials.ts`, `src/sg/ui.tsx`, `src/shell/AppShell.tsx`, `src/pages/**`, `src/preview/**`, `README.md`, `AGENTS.md`
- 验收命令: `nsh check`、`nsh test`、`nsh build`
- 证据: `.agents/reports/2026-12-18-corners/s1/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 1.1 Add `corners(radius: number)` in `src/sg/materials.ts` returning `{ borderRadius: radius, borderCurve: cornerCurve }`; refactor materials (`pane/panel/popover/control/field/primary/badge`) to use it (keep `cornerCurve` export; pills keep `R.pill`).
- [x] 1.2 Sweep every `borderRadius` in `src/**` (shell, all pages incl. showcase, `src/preview/**`, `src/sg/ui.tsx`) to `...corners(r)` (import from materials) or explicit `borderCurve: cornerCurve`; no bare `borderRadius` remains. Do not change radius numeric values.
- [x] 1.3 Add `corner-squircle` to every Tailwind class string containing `rounded` / `rounded-*` in `src/**` (pills stay pills; nsh docs say half-height pills stay pills).
- [x] 1.4 Update README/AGENTS: superellipse corners are enabled app-wide by default via `corners()` / `corner-squircle`; Windows/GPUI fall back to circular.
- [x] Acceptance: `nsh check`, `nsh test`, `nsh build` exit 0; no bare `borderRadius`/bare `rounded` left.

## Slice 2 — gate + docs + evidence

- 文件: `scripts/check-corners.mjs`, `.github/workflows/ci.yml`, `AGENTS.md`, `README.md`
- 验收命令: `node scripts/check-corners.mjs`（含红路径）
- 证据: `.agents/reports/2026-12-18-corners/s2/`
- 回滚: revert 本切片 commit；提交即显式路径

- [x] 2.1 Add `scripts/check-corners.mjs` (Node stdlib): scan tracked `src/**/*.ts(x)` for `borderRadius` not in a `corners(` call or paired with `borderCurve` in the same style object/line context (pragmatic rule: any `borderRadius` occurrence must be on a line/file that uses `corners(` or `borderCurve`), and for every class string containing a `rounded` utility require `corner-squircle`; exit 1 with `file:line` on hits; `--self-test`.
- [x] 2.2 Wire into `.github/workflows/ci.yml`; document in AGENTS/README; red path proof.
- [x] 2.3 Visual/computed proof: web computed `corner-shape: superellipse(...)` on representative shell/page/preview views; web + macOS dark/light screenshots.
- [x] Acceptance: gate green + red path; `nsh check`/`test`/`build`/`check-neutrality.mjs` green.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

> Independent review: MERGE at head `67f8ac1`, PR #16; evidence `.agents/reports/2026-12-18-corners/review/`.

- [x] A 安全红队 / 边界：no capability/network/secrets; no prior-brand strings; no leftover processes/ports.
- [x] B 功能与链路红队：re-run gates + red paths; verify every `borderRadius` is continuous and no radius value changed; class strings include `corner-squircle`; pills remain pills; tests non-tautological.
- [x] C 视觉与设备红队：web + macOS dark/light screenshots; continuous corners visible across shell/pages/preview; no layout/visual breakage.

## Evidence

- `.agents/reports/2026-12-18-corners/`（gate logs、red paths、computed-style proof、web/macOS screenshots、commit binding）
