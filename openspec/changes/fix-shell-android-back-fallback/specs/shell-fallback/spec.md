# Shell fallback, Android blur-less and back routing spec

## Requirement: opaque non-native drawer/overlay fallback

- **WHEN** a shell renders a drawer or overlay sidebar floating over page content on
  a non-native backend (`nativeGlass` resolves false: web, Linux/GTK, Android,
  terminal, or an explicit `nativeGlass={false}` embed)
- **THEN** the drawer/overlay paints one opaque readable fill
  (`nativeSidebarTint(true)` / `sidebarFill(true)`), with no `backdropFilter`, no
  gradient/edge ramp stacks, no ramp base, and no duplicate translucent wrapper
  layer. AppShell's outer band is `sg-shell-drawer-band` with the same opaque fill
  and its shadow; NativeShell's wrapper `native-drawer` and inner
  `native-drawer-sidebar` both carry the opaque fill (so safe-area strips are not
  raw page content); UnifiedShell's `unified-sidebar` in the overlay state carries
  `sidebarFill(true)`.
- **WHEN** the shell is native glass (macOS/Windows/iOS) or on the Windows Mica
  `windowBackdrop="window"` path
- **THEN** the drawer/overlay keeps its existing native material or opaque Mica
  tint path unchanged.
- **WHEN** a docked sidebar renders on a backend whose `backdropFilter` is not
  drawn (Linux/GTK, Android at every API level in nsh 0.11.1, terminal, or explicit
  `nativeGlass={false}`)
- **THEN** it paints the opaque tint without `backdropFilter`; web and Windows
  docked sidebars keep the translucent fill + `BLUR.pane` + ramps with the opaque
  ramp base.
- **WHEN** a non-native fallback drawer/overlay is open
- **THEN** the shell's sidebar blur setting is forced to `"off"` while that overlay
  is actually shown (NativeShell checks `mode() === "drawer" && drawer()`, so
  widening the window back to a docked sidebar restores the ramps), so no ramp
  stack, ramp base or scroll-measurement handler mounts for that overlay.

## Requirement: Android is blur-less at every API level in nsh 0.11.1

- **WHEN** `backdropBlurAvailable()` runs on Android
- **THEN** it is false at every API level (longbridge/nsh#8715: backdrop blur and
  `glassEffect` allocate hundreds of MB of native heap on release builds);
  `nativeMode()` is `"fallback"`, `buildRows` returns the one-layer opaque fallback
  even for `mode: "blur"`, and `rampModeFor` ignores an explicit `"blur"`.
- **WHEN** any public material/style recipe constructs its style on Android
  (`pane`, `panel`, `popover`, `floatingSurface`, `floatingChrome`, `control`,
  `barSurface`, `field`, `primary`, `hudSurface`, AI bubbles / `BubbleReactions` /
  `InputGroup`, `glassPanelSurface`, `liquidControl` / `liquidPopover`, shell
  rail/bar/toolbar/sidebar band/phone nav/sheet, `SmallWindow`)
- **THEN** the style carries no `backdropFilter` and no `glassEffect`, composites
  an opaque token fill over `background`, and keeps its corners/shadows/motion.
  `smallWindowTier` returns `"fallback"` on Android at every API level;
  `SmallWindowTier` has no `"android"` member; `liquidTier` returns `"fallback"`
  on Android at every API level. macOS, Windows, iOS and web paths are unchanged.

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
  sheet) or on a platform that does not call listeners (iOS on a device, desktop
  other than a routed back action)
- **THEN** nsh's own priority applies: dialogs first, then listeners newest-first,
  then default back; iOS keeps listeners registered but never calls them.
