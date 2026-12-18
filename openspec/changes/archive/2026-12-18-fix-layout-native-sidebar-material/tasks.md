# Tasks: native glass sidebar material

Refs #26. Implementer subagent; independent reviewer before merge.

## Slice 1 — helper + layouts (files: `src/sg/window.ts`, `src/sg/window.test.ts`, `src/sg/layout.tsx`, `src/sg/native-shell.tsx`; evidence `.agents/reports/2026-12-18-native-sidebar/s1/`)

- [x] 1.1 Add `systemGlassAvailable(os)` in `window.ts` (macos/windows/ios true; web/linux/android/other false) + unit tests incl. red-path logic.
- [x] 1.2 `AppShell` railPanel + drawer wrapper: native platforms omit `backgroundColor`/`backdropFilter` (keep backdrop props + boxShadow); fallback platforms keep fill + backdropFilter.
- [x] 1.3 `NativeShell` sidebarPanel, sidebarBarStyle, drawer sidebar: same conditional; keep sidebarInk/sidebarFill for fallback and text on native material; ensure toolbar untouched.
- [x] 1.4 Tests assert helper branches; barrel/index test export; gates green.

## Slice 2 — docs + evidence (files: `INTEGRATION.md`, `AGENTS.md`, `README.md` if needed; evidence `.agents/reports/2026-12-18-native-sidebar/s2/`)

- [x] 2.1 Document native vs fallback sidebar background in INTEGRATION (both layouts, window table helper) + AGENTS window shell/public section.
- [x] 2.2 Web screenshots (dark/light) show fallback unchanged; macOS native evidence if host unlocked (NSH_SG_SHELL=native expanded), otherwise document environment boundary + computed/code proof; web computed style confirms fallback fill present.
- [x] 2.3 `nsh.json` `window.transparent: true` for the Windows system blur (nsh build accepts it; macOS captures unchanged), document the requirement, and add headless `viewStyle` branch tests.
- [x] Gates: nsh check/test/build, neutrality, corners, validate strict.

## 审查门禁 (three-axis, independent subagents; P0/P1 = 0 to merge)

- [x] A 安全/边界：no capability/network/secrets; neutrality/corners clean; no leftover processes/ports.
- [x] B 功能/链路：gates + red paths; verify native branch omits backgroundColor/backdropFilter and fallback keeps both in both layouts; docs accurate.
- [x] C 视觉与设备：vision review of web dark/light (fallback unchanged) + macOS native (sidebar vibrancy without app fill) if available.

## Evidence

- `.agents/reports/2026-12-18-native-sidebar/`
