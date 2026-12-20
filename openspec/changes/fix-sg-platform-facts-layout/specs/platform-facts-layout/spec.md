# Platform facts and layout follow-ups spec

## Requirement: Android facts are accurate
- **WHEN** any doc, locale or page states the Android floor or blur details
- **THEN** it says Android 8+ is supported, backdrop blur is a system material from API 31 (Android 12+) with the radius approximated (no "30 pt" iOS-only claim), and opaque Solid Glass is the fallback below API 31.

## Requirement: Shell rail readout follows the shell
- **WHEN** the user collapses or expands the AppShell rail
- **THEN** the Layout page's `Shell rail` readout matches the shell's rail mode, and `AppShell` optionally reports collapse via `onCollapsedChange` / starts collapsed via `defaultCollapsed`.

## Requirement: Narrow layout at the minimum window
- **WHEN** the window is at the minimum width (760 pt)
- **THEN** the Layout page stacks its panes instead of squeezing three columns.

## Requirement: Fallback ramp mode propagates
- **WHEN** a host requests fallback ramps (`sidebarBlurMode="fallback"` or a blur-less host)
- **THEN** the AppShell dock ramp and NativeShell phone ramp use the opaque fallback tint instead of masked blur layers.

## Requirement: NSH-only consumption boundary recorded
- **WHEN** a non-NSH React/Vite/DOM consumer reads INTEGRATION.md
- **THEN** it states Solid Glass is NSH-only (no npm package, no React/DOM adapter) and recommends the nsh web target.
