# Proposal: native glass sidebar — no app background fill on native platforms

Refs #26. Owner feedback 2026-12-18: the sidebar/rail must be the native glass material on macOS/Windows; the app-added background fill belongs only to non-native fallbacks (web, Linux, etc.).

## Why

Both public layouts set `backgroundColor` (and `backdropFilter`) on the sidebar over their system backdrop props
(`macos={{ backdrop: { material: "sidebar" } }}`, `windows={{ backdrop: { material: "blur" } }}`,
`ios={{ backdropMaterial: "regular" }}`). The app fill covers the native material, so macOS/Windows do not show true
vibrancy/Acrylic/Mica. The fill must apply only where no native material exists.

## What changes

- Add `systemGlassAvailable(os)` (true for `macos`, `windows`, `ios`; false for `web`, `linux`, `android`, GPUI/TUI) in
  `src/sg/window.ts` + tests.
- `AppShell` (`src/sg/layout.tsx`) rail + drawer wrapper and `NativeShell` (`src/sg/native-shell.tsx`) sidebar panel,
  sidebar header bar and drawer sidebar: on native glass platforms omit `backgroundColor`/`backdropFilter` so the
  platform backdrop draws; on fallback platforms keep the current fill + `backdropFilter`.
- `nsh.json` sets `"window": { "transparent": true }` so Windows 11 can draw the system blur behind the sidebar; the
  layout roots stay opaque, so macOS looks unchanged. The requirement is documented in INTEGRATION.md/AGENTS.md.
- Update INTEGRATION.md/AGENTS.md and window export table; capture web fallback parity + macOS native evidence (if host
  available); tag `sg-v1.1.1` after review.

## Success criteria

- On `macos`/`windows`/`ios` sidebar styling has no app `backgroundColor`/`backdropFilter`; on `web`/`linux`/etc it has both.
- Gates green; independent review MERGE; docs updated; patch tag `sg-v1.1.1`.
