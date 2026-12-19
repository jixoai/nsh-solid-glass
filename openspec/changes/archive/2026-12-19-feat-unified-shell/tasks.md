# Tasks: feat-unified-shell

- [x] Create `src/sg/unified-shell.tsx` with `UnifiedShell`, `UnifiedShellProps`, full-height sidebar + main, topmost floating `TitleBar` overlay panes, binary sidebar states, native-material fallbacks and slots.
- [x] Add fixture + tests: desktop expanded/collapsed geometry, macOS sidebar↔main control migration, Windows main pane right edge, binary state at intermediate widths (no compact rail), narrow overlay behavior, navigation/slots/labels/appearance callback.
- [x] Export from `src/sg/index.ts`; add preview manifest entry + specimen + en/zh-CN copy; add `src/shell/UnifiedShellDemo.tsx` + `?shell=unified` launch path.
- [x] Reconcile README/AGENTS/INTEGRATION with AppShell family naming (`AppShell`/`NativeShell`/`UnifiedShell`) and `sg-v1.6.0` current pin; bump `src/sg/version.ts` + `nsh.json`.
- [x] Run `nsh check`, `nsh test .`, `nsh build`, all lint gates + self-tests, `gen-lucide --check`, upstream pin `--local`, `gen-icon-data --check`.
- [x] Visual check web: macOS-like control placement expanded/collapsed, Windows/fallback, narrow overlay, light/dark.
- [x] Independent review MERGE (P0=0, P1=0) after opaque-fallback fix; PR #71 merged (`bc4cc31`); tag `sg-v1.6.0` cut at this archive commit; release/Pages/#70/consumer notification completed in the release cut.
