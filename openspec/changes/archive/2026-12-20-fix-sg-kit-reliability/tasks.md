# Tasks: fix-sg-kit-reliability

- [x] Audit and fix mounted-prop snapshots in `src/sg/kit/base.tsx` and `src/sg/ui.tsx` (`Button`, `IconButton`, `Badge`, `Alert`, `Link`, `Input`, `Select`, `Combobox`, `Toggle`, `Spinner`, `Dot`, `Btn`, `Chip`) by reading appearance props through accessors inside JSX bindings.
- [x] Add `BadgeTone` `"info"` with `brand` tint + `toneInk("brand")`; verify contrast gate still passes.
- [x] Add `testID` to `Tabs` items and `CardTitle`/`CardDescription`.
- [x] Fix `NativeShell` sidebar collapse button to use `label("collapseSidebar")`.
- [x] Add Lucide icons `monitor`, `arrow-up-right`, `log-out` via `scripts/gen-lucide.mjs` and update docs.
- [x] Add fixture/tests for dynamic Badge tone, Dot tone, Button/IconButton variant+size, Badge info tone (surface/ink/no remount), NativeShell localized collapse label, Tabs/Card testIDs and new icons.
- [x] Sync README inventory counts with `check-kit-coverage` output; update INTEGRATION icon list; bump version to `1.7.1`.
- [x] Run `nsh check`, full `nsh test .` (272/272), `nsh build`, all gates + self-tests; independent review MERGE (P0=0, P1=0) at `5376587`; PR #80 rebase-merged (`db6fe21`); archived and tagged `sg-v1.7.1`; release/Pages/#79/#78/#76/consumer notification completed in the release cut.
