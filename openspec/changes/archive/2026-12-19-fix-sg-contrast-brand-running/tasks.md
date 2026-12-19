# Tasks: accessible brand and running-status ink

Refs #56 #53. Owner: implementer subagent in worktree `.worktrees/nsh-solid-glass-task-contrast-followup` (branch
`fix/sg-contrast-followup`); independent reviewer + contrast verification before merge. Base `aa47975`.

- [x] 1.1 Extend the accessible semantic-ink helper in `src/sg/materials.ts` to `brand` and `status-running`, preserving hue in light/dark (OKLab mix / equivalent token math; no hard-coded hex, no theme file edits).
- [x] 1.2 Route all raw low-contrast uses through it: `Link tone="brand"`, navigation active icons, `Toast` info icon, `Alert` info icon, AI source/prompt accents, file "renamed" mark, `Dot` busy, AI running text/spinner (grep full repo for remaining raw uses; document any intentional decorative exception).
- [x] 1.3 Extend `scripts/check-contrast.mjs` probes + self-test for brand & status-running inks (WCAG AA 4.5:1 text / 3:1 meaningful marks, on background/card/panel, both schemes), plus source-routing assertions so reverting to raw token fails the gate. Print measured ratios in `--report`.
- [x] 1.4 Tests: update/add component tests where behavior changes; run all gates (`nsh check`, `nsh test`, `nsh build`, every `scripts/check-*.mjs` + self-tests, `git diff --check`).
- [x] 1.5 Evidence: light/dark screenshots of Link brand, active nav, Alert/Toast info, AI running text/spinner, file renamed mark before/after (or measured contrast table + affected screens); store under `.agents/reports/2026-12-19-contrast-brand/`; no leftover processes.
- [x] Commit with identity marker; push branch; open PR `Fixes #56`; do not merge.

## 审查门禁

- [x] A 安全红队 / 边界（独立子代理）：only public-layer/material/gate changes; theme hash unchanged; no new deps; no leftover processes.
- [x] B 功能与链路红队（独立 reviewer）：all listed uses routed; contrast math re-computed independently (OKLab/`color(srgb)` aware); raw-token reversion makes gate red; all gates green.
- [x] C 视觉与设备：light/dark before/after screenshots + contrast report; no unintended hue/visual regression (independent vision check).
- [x] Release sg-v1.5.2（tag、macOS/web release assets、Pages），归档 change。
