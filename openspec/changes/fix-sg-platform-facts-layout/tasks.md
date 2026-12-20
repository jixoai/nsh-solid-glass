# Tasks: fix-sg-platform-facts-layout

- [x] Fix Android facts in `research/platform-matrix-0.10.md`, `locales/platform.*`, `locales/overview.*` (Android 8+, blur from API 31, drop iOS-only 30 pt claim, opaque fallback below 31).
- [x] Add optional `defaultCollapsed`/`onCollapsedChange` to `AppShell`; wire the demo wrapper + Layout page `Shell rail` readout to the real collapsed state; test both states.
- [x] Raise the Layout page narrow threshold (760 → ~800–860) so the minimum window stacks panes; add a test.
- [x] Verify safe-area left/right use in AppShell/NativeShell; fix any gap.
- [x] Propagate the fallback mode to AppShell dock ramp and NativeShell phone ramp; test fallback rows.
- [x] Add tests guarding readout and title-bar honesty.
- [x] Add the NSH-only consumption note to `INTEGRATION.md` (non-NSH React/Vite not supported; use web target) for #75.
- [x] Run `nsh check`, targeted tests, `nsh test .`, all gates, `nsh build`; commit.
