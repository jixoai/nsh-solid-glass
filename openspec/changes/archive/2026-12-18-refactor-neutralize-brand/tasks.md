# Tasks: T0 — strip prior-brand coupling (neutral repo)

Refs #8. Owner: implementer subagent in a worktree; independent reviewer before merge. Runs after `fix-baseline-nsh-010`
(merged) and before `feat-native-window-layout`; `feat-native-glass`/`feat-components-preview-panel` content must be
rebased first or neutralized here. Do not touch `src/sg/**` public APIs; keep behaviour identical.

## Slice 1 — identity + screens (owner: implementer)

- 文件: `nsh.json`, `src/shell/AppShell.tsx`, `src/pages/registry.ts`, legacy page folder→`src/pages/showcase/**`, `src/pages/Overview.tsx`, `App.test.tsx`, `scripts/capture-web.sh`
- 验收命令: `nsh check`、`nsh test`、`nsh build`、截图
- 证据: `.agents/reports/2026-12-18-neutralize/s1/`（绑定 commit + dirty 状态）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 1.1 `nsh.json`: `"name": "NSH Solid Glass"`, `"id": "org.nshsolidglass.demo"` (neutral reverse-DNS; keep version/theme/capabilities).
- [x] 1.2 `AppShell.tsx`: sidebar brand `Solid Glass` (keep subtitle `NSH · Theme demo` or `NSH DEMO`), no prior brand.
- [x] 1.3 Rename the legacy page folder to `src/pages/showcase/` (Store/Detail/Settings/Downloads/data); registry ids `showcase-store|detail|settings|downloads`, titles `Showcase · Store/…`, group `Showcase`, detail copy neutral; update Overview walk links (`showcase-store`), `App.test.tsx` brand/nav assertions, `scripts/capture-web.sh` page ids/titles.
- [x] 1.4 Update `App.test.tsx` brand expectation to `Solid Glass` and navigation assertions to the new titles; tests must fail if the brand/nav changes back.
- [x] Acceptance: `nsh check`/`nsh test`/`nsh build` exit 0.

## Slice 2 — neutral copy + data + docs (owner: implementer)

- 文件: `src/pages/{Collections,Controls,Editors,Forms,Layout,Navigation,Overlays,Text,Overview,Platform,Coverage}.tsx`, `src/pages/showcase/**`, `README.md`, `AGENTS.md`, `scripts/e2e-report-gen.mjs`
- 验收命令: `nsh check`/`nsh build`、`node scripts/check-neutrality.mjs`（若已加）
- 证据: `.agents/reports/2026-12-18-neutralize/s2/`
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 2.1 Sample data/copy: replace prior publisher/product names with neutral fictional ones (no prior brand); app names generic (e.g. `Browser Bridge`, `Omni Studio`, `Demo Tool`, `Computer Use Agent`, `Failing Tool`, `Revive Tool`), publisher neutral (e.g. `Glassworks`); settings path `~/Library/Application Support/SolidGlass/…`; Wi-Fi SSID neutral; `catalog.<prior-domain>` → `catalog.example.test`; doc links `https://www.<prior-domain>/docs…` → remove or `https://example.test/docs`; old-brand Chinese copy (`…中心` etc.) neutralized.
- [x] 2.2 Replace prior-product prose in Overview/Platform/Coverage/README/AGENTS/Forms/Navigation/Overlays/Collections comments with neutral wording (`the app`, `a production app`, `Showcase`); keep generic positional uses of "center" (layout/flex) untouched.
- [x] 2.3 README/AGENTS: remove prior-brand intro sentences and private-host demo/report links; replace with neutral description + local run instructions; keep `deploy` references only if neutral (remove dead private URLs).
- [x] 2.4 `scripts/e2e-report-gen.mjs` default brand → `Solid Glass · 端到端交付报告`.
- [x] Acceptance: `grep -Rni` for brand variants in `src/`, `scripts/`, `README.md`, `AGENTS.md`, `nsh.json` yields only the checker's own definition; `nsh check`/`nsh test`/`nsh build` green.

## Slice 3 — historical artifacts + neutrality guard (owner: implementer)

- 文件: `openspec/changes/{nsh-solid-glass-demo,nsh-native-gap-research}/**`, `reports/**`, `research/**`, `scripts/check-neutrality.mjs`, `.github/workflows/ci.yml`, `AGENTS.md`
- 验收命令: `node scripts/check-neutrality.mjs`（含红路径）
- 证据: `.agents/reports/2026-12-18-neutralize/s3/`（绿 + 篡改红路径）
- 回滚: revert 本切片 commit；完成即显式路径提交

- [x] 3.1 Sanitize old `openspec/changes/nsh-solid-glass-demo` & `nsh-native-gap-research` (replace prior brand/private domains/product names with neutral wording; do not alter historical truth more than needed); sanitize any prior-brand strings in `research/**` (archived patches/README).
- [x] 3.2 Old `reports/2026-11-03-*` carry prior-brand screenshots/report HTML: remove the branded artifacts (git rm the directory or sanitize text + drop branded images); note the removal in the change/PR (evidence history stays in git).
- [x] 3.3 Add `scripts/check-neutrality.mjs`: scan `git ls-files` for forbidden tokens (prior brand/domain/app-id/legacy page folder and ids) built dynamically so the script doesn't self-match; exit 1 with file:line on hit; allowlist only the script itself; wire into CI as a step; document in AGENTS/README.
- [x] 3.4 Red path: plant a forbidden token in a temp tracked file → checker exits 1; remove it → exits 0.
- [x] Acceptance: `node scripts/check-neutrality.mjs` exit 0; full `nsh check`/`nsh test`/`nsh build` green.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [x] A 安全红队 / 边界：capability/env 无扩大，无密钥/私有域名/私有路径，无新增外链请求；由独立子代理复核。
- [x] B 功能与链路红队：逐项核对 identity/screens/copy/docs 中立性；复跑 check/test/build/neutrality（含红路径）；确认无行为回退；由独立 reviewer 子代理复核。
- [x] C 视觉与设备红队：web + macOS 明暗截图，品牌行/导航/Showcase 页/样本数据均为中性且无破版；由独立 vision 子代理复核。

## Evidence

- `.agents/reports/2026-12-18-neutralize/`（命令输出、neutrality 绿/红路径、截图、绑定 commit）
