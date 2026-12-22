# Tasks: fix-sg-windows-frameless-controls

- [x] `appWindowControls`/`WINDOW_CAPTION_WIDTH`/`WINDOW_CAPTION_BUTTON` in `src/sg/window.ts` + unit tests.
- [x] Shared `WindowCaptionControls` in `src/sg/shell-core.tsx` with `windowControl` views, hover states, maximized restore glyph, `ShellLabels` keys.
- [x] Wire into AppShell, NativeShell and UnifiedShell (right reserve + overlay) without changing native/Mica/macOS/web paths.
- [x] Locales en/zh-CN + demo wrappers `t()` labels; INTEGRATION/AGENTS notes; contract gate rule + self-test.
- [x] `nsh check`, `nsh test .`, all gates, `nsh build`; independent review; merge and release.
