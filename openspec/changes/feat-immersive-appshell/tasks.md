# Tasks: feat-immersive-appshell

- [x] Add `AppShell` `contentMode: "padded" | "fullBleed"` (no Scroll/padding/cap, `PageStack fill`) working in classic and `floatingCanvas`; keep `showStatusDock`.
- [x] Add `AppShell` `topBar?: JSX.Element | ((activeId) => JSX.Element)` + `topBarPlacement?: "center" | "replaceTitle"` inside native `TitleBar`, with narrow title fallback and safe-area/drag preservation.
- [x] Add `PanelTabs` `parts?: "all" | "strip" | "panels"`, `actions?: JSX.Element`, `tooltipDelay?: number`, optional `renderPanel`; split strip/panels works controlled.
- [x] Add `PanelTab` `status` (`PanelTabStatus`) + `statusLabel`, `tooltip` (JSX/string) + `tooltipLabel` via `HoverCard`; accessible labels via `PanelTabsLabels.status`; horizontal/vertical strips.
- [x] Add fixtures/tests: fullBleed geometry/layout/classic+floating; topBar geometry/function reactivity/placement/narrow; PanelTabs parts/status/tooltip/actions/orientation; 1440/760/390; light/dark visually checked.
- [x] Update preview specimen + copy for status/tooltip; INTEGRATION Craft + browser recommended compositions; README/AGENTS/INTEGRATION pins/naming; bump `src/sg/version.ts` + `nsh.json` to `1.7.0`.
- [x] Run `nsh check`, `nsh test .`, `nsh build`, all lint gates + self-tests, `gen-lucide --check`, upstream pin `--local`, `gen-icon-data --check`.
- [x] Visual check web (Craft fullBleed+topBar tabs, browser statuses/tooltips if applicable, light/dark, 1440/760/390, classic/floating).
- [ ] Independent review (MERGE), merge PR, archive this change, tag `sg-v1.7.0`, publish Release + Pages, close #72/#73 and notify consumers.
