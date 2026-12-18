# Tasks: public layout entry

Refs #22. Implementer subagent; independent reviewer before merge.

## Slice 1 — public layout component (files: `src/sg/layout.tsx`, `src/shell/AppShell.tsx`, `src/sg/index.ts`, `src/sg/index.test.ts`, layout test; evidence `.agents/reports/2026-12-18-public-layout/s1/`)

- [ ] 1.1 Add `src/sg/layout.tsx` with `AppShell` + `ShellItem`/`ShellBrand`/`AppShellProps`: items/activeId/onNavigate, brand (name/subtitle/glyph/logo), title/subtitle (default active item), headerActions/headerMeta, children, statusLeft/statusRight/showStatusDock, railFooter, appearanceToggle, ambientLight, contentMaxWidth. Built-in TitleBar/system backdrops/ambient light/responsive rail/drawer/progressive-blur dock. No demo imports.
- [ ] 1.2 Rewrite `src/shell/AppShell.tsx` as thin demo wrapper injecting demo pages nav/brand/chips/status; preserve behavior (App.test.tsx).
- [ ] 1.3 Barrel: export AppShell + types from `src/sg/index.ts`; extend `src/sg/index.test.ts`; add layout test (pure helpers/render props if testable) and run `nsh test`.
- [ ] Acceptance: `nsh check`/`nsh test`/`nsh build` green; no `pages/registry` import in `src/sg`.

## Slice 2 — contract docs + evidence (files: `INTEGRATION.md`, `README.md`, `AGENTS.md`; evidence `.agents/reports/2026-12-18-public-layout/s2/`)

- [ ] 2.1 Update INTEGRATION.md public layer to include `src/sg/layout.tsx`/AppShell; document props/slots, demo wrapper, `nsh.json` `window` config for hidden titleBar, light/dark + surface notes, tag `sg-v1.1.0`; update README/AGENTS.
- [ ] 2.2 Capture screenshots (web + macOS dark/light) verifying demo shell unchanged; record computed/behavior proof; reap processes.
- [ ] Acceptance: docs consistent; gates green.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [ ] A 安全/边界：no capability/network/secrets; neutrality clean; no demo imports in sg/layout; no leftover processes/ports.
- [ ] B 功能/链路：gates + red paths; API slots/reactivity verified; demo tests/screenshots unchanged; barrel exports complete.
- [ ] C 视觉与设备：vision subagent review of screenshots (web/macOS dark/light) confirms shell visuals unchanged & responsive.

## Evidence

- `.agents/reports/2026-12-18-public-layout/`
