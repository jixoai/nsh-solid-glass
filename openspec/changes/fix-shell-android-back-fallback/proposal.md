# Change: opaque non-native drawer/overlay fallback, Android always blur-less (nsh#8715) and Android back routing in all three shells

Additive on top of `sg-v2.9.13`. No breaking runtime API change, no
theme/motion/runtime/version change. Intentional visual change on non-native
drawers/overlays (web included). Public type change: the exported
`SmallWindowTier` union narrows and drops its `"android"` member (consumers
annotating or exhaustively switching on `SmallWindowTier` must remove the
`android` branch; `smallWindowTier()` returns `"fallback"` for Android at every
API level). Android becomes blur-less at every API level until nsh fixes
longbridge/nsh#8715.

Coordination: PR #180 (`fix-sg-small-window-material`) keeps an `"android"` tier
with API 31+ blur in its rule (h) fixture; it must rebase after this PR and drop
the Android tier/blur — Android blur-less is owned by this change, and rule (x)
pins the post-#179 state.

## Why

A consumer app on Android (`gaubee-x`, 390 dp phone) reported two Solid Glass shell
issues, and then found a serious nsh 0.11.1 Android bug:

1. **The AppShell drawer fallback on Android looked wrong** — greyish, page text
   showed through, the layers did not read right. On Android `systemGlassAvailable`
   is false, so `nativeGlass` resolves false; the drawer then painted a translucent
   `token("sidebar")` plus `backdropFilter: BLUR.pane` on the inner rail panel, a
   second translucent wrapper fill on the outer band, and progressive edge blur
   stacks over that translucent group. A drawer floats over the page, so 50 % alpha
   lets page text ghost through the nav and the translucent layers read
   washed/grey. `NativeShell`'s drawer duplicated the translucent wrapper plus inner
   blur/fill, and `UnifiedShell`'s narrow overlay sidebar used the translucent tint
   + blur whenever `backdropBlurAvailable()` was true, even though it floats over
   the page.
2. **Android's back button was not routed by the shells.** nsh 0.11.1 exposes
   `BackHandler.on("press", listener)` from `nsh/mobile` (dialogs handle back first,
   then listeners newest-first, first returning true handles, otherwise core sends
   `Command::Back` — innermost stack pops, else app exits). A consumer with a shell
   had no shell-level hook: pressing back with the drawer open exited the app
   instead of closing the drawer, and an app with in-page history had to wire its
   own listener in addition to the shell.
3. **nsh 0.11.1 Android backdrop blur allocates hundreds of MB of native heap**
   (longbridge/nsh#8715, unfixed on nsh main `73a65255`): on Android API 31+
   release builds every view with `backdropFilter` (e.g. `blur(26px) saturate(180%)`
   = `BLUR.pane`/`panel()`) leaks native heap; ~20 blur surfaces reach ~1 GB and
   lowmemorykiller kills the app within ~3 s. `glassEffect: "regular"/"clear"` on
   Android allocates ~990 MB. The same page with blur off + opaque tokens is ~36 MB.
   An earlier fix kept Android API 31+ blur-capable, which is wrong for nsh 0.11.1:
   Android must be blur-less everywhere until nsh fixes the bug and the pin moves.

## What

### 1. Non-native drawer/overlay fallback is one opaque readable surface

- **`AppShell`**: when `!nativeGlass`, an open drawer's inner rail panel and its
  outer band (`sg-shell-drawer-band`, newly testable) both paint
  `nativeSidebarTint(true)` with no `backdropFilter`; the band keeps its one fill
  and the single hairline+shade shadow, no duplicate translucent layer. While that
  opaque drawer is open, `useSidebarBlur` is forced to `"off"`, so no measurement
  handlers, ramp stacks or ramp base mount. Native and Mica drawers stay
  material-only/wash.
- **`NativeShell`**: the drawer's outer wrapper `native-drawer` paints the same
  opaque `nativeSidebarTint(true)` fill on `!nativeGlass` (so its safe-area
  padding strips are not raw page content), and the inner panel
  `native-drawer-sidebar` paints it too; ramps are forced off while that drawer is
  open (`mode() === "drawer" && drawer()` so widening the window back to a docked
  sidebar re-enables the ramps). Native wrappers stay clear.
- **`UnifiedShell`**: a narrow overlay sidebar on a non-native backend
  (`overlayOpaque = overlay() && !nativeGlass`) always paints `sidebarFill(true)`
  with no blur and ramps forced off because it floats over the main content.
- **Docked sidebars** on blur-capable non-native backends (web/Windows) keep the
  translucent fill + `BLUR.pane` + ramps with the opaque ramp base.

### 2. Android is always blur-less in nsh 0.11.1 (longbridge/nsh#8715)

- New internal `src/sg/blur-gate.ts` is the single gate: `blurBlocked(os, idiom)`
  (Linux/GTK, Android at every API level, terminal), `liveBlurBlocked()`,
  `blurStyle(blur)` and `surfaceStyle(fill, blur)` (opaque token fill composite on
  blur-less hosts).
- **`progressive-blur.tsx`**: `backdropBlurAvailable()` returns false for Linux,
  **Android (all API levels; drop the API-level parse)** and terminals;
  `nativeMode()` → `fallback`; `buildRows` forces fallback even when a caller passes
  `mode: "blur"` on a blur-less live host.
- **`shell-core.tsx`**: `rampModeFor` returns fallback on a blur-less live host
  (explicit `sidebarBlurMode: "blur"` ignored); `sidebarBlurCapable(explicitNativeGlass)`
  remains `backdropBlurAvailable() && explicitNativeGlass !== false`; iOS-only
  `backdropFilter` in `floatingChromeStyle` gated.
- **`materials.ts`**: `pane`, `panel`, `popover`, `floatingSurface`,
  `floatingChrome`, `control`, `barSurface`, `field`, `primary` route through
  `surfaceStyle`/`blurStyle`/`liveBlurBlocked` (opaque token composite, no
  `backdropFilter` on Android/Linux/terminal); `hudBlurAvailable` delegates to
  `blurBlocked` (no stale API 31 check).
- **`kit/ai.tsx`**, **`kit/solid-ai.tsx`**: bubble surfaces, `BubbleReactions`,
  `InputGroup` and `glassPanelSurface` route through `surfaceStyle`.
- **`kit/liquid.tsx`**: `nativeMaterialTier` returns null for Android at every API
  level; `liquidControl`/`liquidPopover` use `liveBlurBlocked()` + `surfaceStyle`
  and omit `glassEffect`.
- **`small-window.tsx`**: `smallWindowTier` sends Android at every API level to
  `"fallback"`; `SmallWindowTier` drops its `android` member; `windowFrameStyle`
  gates `backdropFilter`/`glassEffect` through `blurStyle`/`liveBlurBlocked`.
- **Shells** (`layout`, `native-shell`, `unified-shell`): every inline
  `backdropFilter` site (toolbar, bar, sidebar band, phone nav bar, popover sheet,
  capsule/search pills, iOS branches) is gated by `surfaceStyle`/`blurStyle`/
  `liveBlurBlocked`.
- Quoted Chrome / macOS / Windows(Mica) / iOS material and glass paths are
  unchanged. Native macOS/Windows(Mica)/iOS material and glass paths are unchanged.

### 3. `onBack?: () => boolean` on all three shells

- `AppShellProps`, `NativeShellProps`, `UnifiedShellProps` gain
  `onBack?: () => boolean`.
- Each shell registers ONE `nsh/mobile` `BackHandler.on("press", listener)` in an
  `effect` (the returned stop function removes it on unmount). The listener:
  1. If the shell's own overlay is open (AppShell drawer, NativeShell drawer,
     UnifiedShell overlay sidebar), close it (`onCollapsedChange(true)` for
     UnifiedShell) and return `true` without calling `onBack`.
  2. Otherwise return `props.onBack?.() === true` — `false` or omitted lets the
     press fall through to nsh's default back (stack pop / app exit).
- Callback and overlay state are read at press time; the phone More sheet is a
  native `Dialog` and takes back before listeners. iOS keeps listeners but never
  calls them on a device; desktop back actions route through the same root
  `BackPress`. No new public export.

### Preview, tests and gates

- New `src/sg/blur-gate.fixture.tsx` (Android API 33 and web readouts: every recipe,
  small window, liquid and ramp mode).
- `src/sg/layout.test.ts`: opaque drawer/web/Linux/Android + band, Android API 33
  drawer opaque/no ramps, blur-gate fixture readouts (Android all recipes opaque
  no blur; web unchanged); stale comment fixed.
- `src/sg/native-shell.test.tsx`: drawer outer + inner opaque on non-native, safe-
  area notch strips on Android/web, floating fallback; Android no ramps/base.
- `src/sg/sidebar-blur.test.tsx`: Android API 33/0 docked 1-layer opaque fallback
  with opaque fill and no base; explicit `sidebarBlurMode="blur"` ignored on
  Android; NativeShell drawer at 700 → widen 1280 restores docked ramps + base.
- `src/sg/unified-shell.test.tsx`: Android API 33/0 docked opaque with no base,
  overlay opaque.
- `src/sg/index.test.ts`: HUD `hudSurface`/`hudBackdrop` blur-less on Android
  30/26/31/33/35/unreadable; `small-window.test.tsx` Android all versions →
  fallback; `kit/liquid.test.tsx` Android all versions → fallback.
- `src/sg/intent.fixture.tsx` + `src/sg/intent.test.tsx`: all three shells' back
  routing — overlay closes first without `onBack`, `onBack` true handles, false
  falls through to `NavStack` pop, Android AppShell with/without `onBack`, iOS back
  handled, unmount removes the listener (`Toggle shell` control); indentation fixed.
- Full suite stays 715 tests / 77 files.
- `scripts/check-kit-contracts.mjs` rule (x): 41 probes + 36 self-test cases
  (640 → 676 self-checks) pin the Android always-blur-less rule (`blur-gate.ts`,
  `backdropBlurAvailable`, `buildRows`, materials/ai/solid-ai/liquid/small-window),
  drawer/overlay branch fill anchoring (mutation reverting AppShell drawer to
  `token("sidebar")` or dropping NativeShell wrapper fill fails), NativeShell's
  `mode() === "drawer"` blur guard, `sidebarBlurCapable`, `onBack` and BackHandler
  wiring.
- Docs: `AGENTS.md` bullet + current-tree counts, `INTEGRATION.md` HUD/fallback/
  shared-contract/migration notes, `research/platform-matrix-0.10.md`,
  `research/liquid-glass.md`, `locales/overview.*`, `locales/platform.*`,
  `locales/progressive-blur.*`, `src/pages/platform-facts.ts` (Android `blurTone`
  destructive) + `App.test.tsx`.

## Non-goals

- No Android real-host capture; verification is headless nsh 0.11.1 plus the
  consumer's nsh#8715 measurement. Blur re-enables only after an nsh fix + pin bump.
- No new shell overlay APIs (e.g. closing a docked sidebar) and no routing of
  Escape on desktops beyond what nsh already sends to the root back event.
- No version bump or tag in this change (`sg-v2.9.13` stays current).

## Risks / limits

- Android blur is disabled for every API level based on nsh#8715; if a host embeds
  a different renderer on Android it is still blur-less (conservative).
- Headless `viewStyle` exposes no `backdropFilter`; the blur gate is proven through
  pure recipe readouts (`blur-gate.fixture.tsx`, HUD/small-window/liquid helpers),
  not a native pixel capture.
- Optional `onBack` must be read at press time; the shells read `props.onBack`
  directly inside the listener closure (props are live in this runtime).
