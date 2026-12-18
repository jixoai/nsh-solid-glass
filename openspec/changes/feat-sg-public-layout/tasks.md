# Tasks: public layouts (glass + native)

Refs #22. Owner directive 2026-12-18: consumer apps use nsh-solid-glass's default layout; the native reference set
(fig2/fig3) adds the native shell scenario. Implementer subagent; independent reviewer before merge.

## Slice 1 — public layouts (files: `src/sg/layout.tsx`, `src/sg/native-shell.tsx`, `src/shell/AppShell.tsx`,
`src/shell/NativeShellDemo.tsx`, `src/sg/index.ts`, `src/sg/*.test.*`, fixtures, `nsh.json`, `scripts/capture-macos.sh`;
evidence `.agents/reports/2026-12-18-public-layout/s1/`)

- [x] 1.1 Add `src/sg/layout.tsx` with the glass `AppShell` + `ShellItem`/`ShellBrand`/`ShellStatus`/`AppShellProps`:
  items/activeId/onNavigate, brand, title/subtitle, headerActions/headerMeta, children, statusLeft/statusRight/
  showStatusDock, railFooter, appearanceToggle, ambientLight, contentMaxWidth. Built-in TitleBar/system backdrops/
  ambient light/responsive rail/drawer/progressive-blur dock. No demo imports.
- [x] 1.2 Add `src/sg/native-shell.tsx` with `NativeShell` for the native reference fig2/fig3 shell: one full-width
  `TitleBar` with separate sidebar-vibrancy and toolbar fills, traffic lights in the sidebar band, ~192 pt grouped
  sidebar with counts/search/footer and one rounded selected row, collapse to a hidden sidebar with the 31 pt circular
  toggle in the toolbar; 44 pt toolbar with 14/11 title, full-pill action clusters, circular actions and a 31 pt search
  pill; distinct content surface; Windows horizontal nav strip; narrow-desktop drawer + compact toolbar; phone bottom
  nav (4 + More) with a 68% More sheet, grabber and progressive ramp. No demo imports.
- [x] 1.3 Rewrite `src/shell/AppShell.tsx` as a thin glass demo wrapper and add the demo-only `src/shell/NativeShellDemo.tsx`
  evidence entry. Demo glass visuals/tests stay intact.
- [x] 1.4 Barrel: export `AppShell`, `NativeShell`, `groupItems` + types from `src/sg/index.ts`; extend `index.test.ts`.
- [x] 1.5 Tests: `groupItems`, glass defaults/navigation (`src/sg/layout.test.ts` + fixture) and NativeShell sections/
  counts/nav, collapse, narrow drawer/compact toolbar, Windows strip and phone More sheet (`native-shell.test.tsx` +
  fixture).
- [x] Acceptance: `nsh check`/`nsh test`/`nsh build` green; no `pages/registry` import in `src/sg`.

## Slice 2 — contract docs + evidence (files: `INTEGRATION.md`, `README.md`, `AGENTS.md`,
`openspec/changes/feat-sg-public-layout/**`; evidence `.agents/reports/2026-12-18-public-layout/s2/`)

- [x] 2.1 INTEGRATION/README/AGENTS: public layer includes both layouts; scenario table (glass gallery vs native app),
  API/slots, demo wrappers, `nsh.json` hidden titleBar, light/dark token-derived surfaces, platform/Windows/mobile
  behaviour, `sg-v1.1.0`.
- [x] 2.2 Web evidence: glass dark/light 1440 Overview/Layout + narrow 900/420 drawer; NativeShell dark/light expanded
  and collapsed 1440, compact 700, phone 420 + More sheet. macOS evidence: glass dark/light Overview/Layout and
  NativeShell dark expanded/collapsed. NativeShell macOS light capture was blocked after the host session locked
  (`CGSSessionScreenIsLocked: true`: the host opens no window); web light is the light proof.
- [x] 2.3 Record computed/behaviour proof (tests: selected state, title updates, scroll reset, collapse, More) and
  clean up every server/host; gates in `final-*`.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [ ] A 安全/边界：no capability/network/secrets; neutrality clean; no demo imports in sg layouts; no leftover processes/ports.
- [ ] B 功能/链路：gates + red paths; API slots/reactivity verified; demo tests/screenshots unchanged; barrel exports complete.
- [ ] C 视觉与设备：vision subagent review of screenshots (web/macOS dark/light) confirms both layouts and responsive states.

## Evidence

- `.agents/reports/2026-12-18-public-layout/`
