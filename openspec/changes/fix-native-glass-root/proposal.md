# Change: native glass root

## Why

Issue #37 (downstream consumer report): both public layouts painted `backgroundColor: token("background")` on the root
(`sg-shell`, `native-shell`) while the sidebar used `macos={{ backdrop: { material: "sidebar", blending: "withinWindow" } }}`.
The material blurred the opaque root fill, so macOS/Windows consumers saw a flat background instead of the native glass sidebar.

## What Changes

- `AppShell`: root transparent on native glass (fallback keeps `token("background")`); the content column carries `token("background")` so pages stay readable.
- `NativeShell`: root transparent on native glass (fallback keeps `token("background")`); content keeps `contentFill()`; sidebar band uses `behindWindow`.
- `AppShell` rail and `NativeShell` sidebar/titlebar use `blending: "behindWindow"` on macOS so the desktop shows
  through the material; drawers use `withinWindow`; web/Linux fallbacks are unchanged.
- `nativeGlass?: boolean` override lets embedding hosts without a material (GPUI) keep the opaque fallback.
- Tests assert root transparent + content background; INTEGRATION/README/AGENTS updated.

## Impact

- Public layouts only (`src/sg/layout.tsx`, `src/sg/native-shell.tsx`); consumers keep `window.transparent: true`.
- No fallback change; no theme change.
