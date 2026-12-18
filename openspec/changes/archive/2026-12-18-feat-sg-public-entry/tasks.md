# Tasks: public sg entry + contract + corners follow-ups

Refs #17, #18. Owner: implementer subagent; independent review before merge.

## Slice 1 — public barrel + integration doc (files: `src/sg/index.ts`, `src/sg/index.test.ts`, `INTEGRATION.md`, `README.md`, `AGENTS.md`; evidence `.agents/reports/2026-12-18-public-entry/s1/`)

- [x] 1.1 Add `src/sg/index.ts` barrel re-exporting the public layer (ui primitives, materials/constants/functions, Icon/IconName, progressive-blur, window helpers), resolving duplicate names (selected/pressed) cleanly; add `src/sg/index.test.ts` asserting the public symbols exist.
- [x] 1.2 Add `INTEGRATION.md` matching issue #17 (consumption, pin/tag, config, theme overrides, platform/TUI notes, migration slices, what consumers provide); link from README/AGENTS.
- [x] Acceptance: `nsh check`/`nsh test`/`nsh build` green.

## Slice 2 — corners P2 cleanup + archive (files: `src/pages/Platform.tsx`, `src/pages/Layout.tsx`, `scripts/check-corners.mjs`, `AGENTS.md`, `README.md`, `openspec/changes/**`; evidence `.agents/reports/2026-12-18-public-entry/s2/`)

- [x] 2.1 Remove duplicate `borderCurve` beside `...corners()` in `Platform.tsx` and `Layout.tsx`.
- [x] 2.2 Harden `scripts/check-corners.mjs`: detect rounded tokens in template literals/conditional expressions/multiline class props, scan per-corner radii (`borderTopLeftRadius` etc.), ignore comments/strings that are not styles, allow legitimate multiline `borderRadius`+`borderCurve`; extend `--self-test` probes; update AGENTS/README wording (web fit rule/pills).
- [x] 2.3 Tick review gates for `feat-default-continuous-corners` and archive it under `openspec/changes/archive/2026-12-18-feat-default-continuous-corners/`.
- [x] Archive this change after merge.
- [x] Acceptance: all gates green + red paths.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [x] A 安全/边界：no capability/network/secrets; neutrality clean; no leftover processes/ports.
- [x] B 功能/链路：barrel/test/gates/red paths; INTEGRATION accuracy vs issue #17; archive validity.
- [x] C 视觉与设备：vision subagent review of continuous-corners screenshots (web/macOS dark/light) confirms curve/no breakage.
