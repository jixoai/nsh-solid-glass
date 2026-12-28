# Shell fallback and back routing spec

## Requirement: opaque non-native drawer/overlay fallback

- **WHEN** a shell renders a drawer or overlay sidebar floating over page content on
  a non-native backend (`nativeGlass` resolves false: web, Linux/GTK, Android,
  terminal, or an explicit `nativeGlass={false}` embed)
- **THEN** the drawer/overlay paints one opaque readable fill
  (`nativeSidebarTint(true)` / `sidebarFill(true)`), with no `backdropFilter`, no
  gradient/edge ramp stacks, no ramp base, and no duplicate translucent wrapper
  layer. AppShell's outer band is `sg-shell-drawer-band` with the same opaque fill
  and its shadow; NativeShell's wrapper `native-drawer` is clear and the inner
  `native-drawer-sidebar` carries the opaque fill; UnifiedShell's
  `unified-sidebar` in the overlay state carries `sidebarFill(true)`.
- **WHEN** the shell is native glass (macOS/Windows/iOS) or on the Windows Mica
  `windowBackdrop="window"` path
- **THEN** the drawer/overlay keeps its existing native material or opaque Mica
  tint path unchanged.
- **WHEN** a docked sidebar renders on a backend whose `backdropFilter` is not
  drawn (Linux/GTK, Android below API 31, terminal, or explicit
  `nativeGlass={false}`)
- **THEN** it paints the opaque tint without `backdropFilter`; only web, Windows
  and Android API 31+ keep the translucent fill + `BLUR.pane` + ramps with the
  opaque ramp base.
- **WHEN** a non-native fallback drawer/overlay is open
- **THEN** the shell's sidebar blur setting is forced to `"off"`, so no ramp stack,
  ramp base or scroll-measurement handler mounts for that overlay.

## Requirement: truthful Android backdrop-blur capability

- **WHEN** `backdropBlurAvailable()` runs on Android
- **THEN** it is true only from API 31 (Android 12+) — read from
  `platform.version`'s API level — and false below 31 or when unreadable;
  `nativeMode()` and every ramp host follow it. `sidebarBlurCapable(explicitNativeGlass)`
  is `backdropBlurAvailable() && explicitNativeGlass !== false`.

## Requirement: shell back routing (`onBack`)

- **WHEN** `AppShell`, `NativeShell` or `UnifiedShell` mounts
- **THEN** it registers exactly one `nsh/mobile` `BackHandler.on("press")`
  listener in an `effect` and returns its stop function (removed on unmount).
- **WHEN** a back press arrives while the shell's own overlay is open (AppShell
  drawer, NativeShell drawer, UnifiedShell overlay sidebar)
- **THEN** the shell closes the overlay (UnifiedShell also reports
  `onCollapsedChange(true)`) and returns `true` without calling `onBack`.
- **WHEN** no shell overlay is open and `onBack` is provided
- **THEN** the listener returns `props.onBack() === true`; `true` handles the press
  (nothing else changes) and `false` falls through to nsh's default back (the
  innermost `NavStack` pops, else the app exits).
- **WHEN** `onBack` is omitted
- **THEN** overlays still close on back and every other press falls through.
- **WHEN** the back press is taken by a native Dialog (NativeShell's phone More
  sheet) or on a platform that does not call listeners (iOS on device, desktop
  other than a routed back action)
- **THEN** nsh's own priority applies: dialogs first, then listeners newest-first,
  then default back; iOS keeps listeners registered but never calls them.
