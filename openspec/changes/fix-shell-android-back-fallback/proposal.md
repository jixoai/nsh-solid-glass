# Change: opaque non-native drawer/overlay fallback + Android back routing in all three shells

Additive on top of `sg-v2.9.13`. No breaking change, no default change, no
theme/motion/runtime/version change.

## Why

A consumer app on Android (`gaubee-x`, 390 dp phone) reported two Solid Glass shell
issues:

1. **The AppShell drawer fallback on Android looked wrong** — greyish, page text
   showed through, the layers did not read right. On Android `systemGlassAvailable`
   is false, so `nativeGlass` resolves false; the drawer then painted a translucent
   `token("sidebar")` (dark `oklch(0.11 0 0 / 50%)`, light `oklch(0.975 ... / 44%)`)
   plus `backdropFilter: BLUR.pane` on the inner rail panel, a second translucent
   wrapper fill on the outer band, and progressive edge blur stacks over that
   translucent group. A drawer floats over the page, so 50 % alpha lets page text
   ghost through the nav and the translucent layers read washed/grey. On Android
   below API 31 the backdrop filter is not drawn at all, leaving the translucent
   fill bare. `NativeShell`'s drawer had the same duplicate translucent wrapper plus
   inner blur/fill, and `UnifiedShell`'s narrow overlay sidebar used the translucent
   tint + blur whenever `backdropBlurAvailable()` was true (Android reports true),
   even though it floats over the page. Also `backdropBlurAvailable()` claimed
   Android draws a backdrop filter at every API level, while Android draws its
   system blur material only from API 31 (Android 12+).
2. **Android's back button was not routed by the shells.** nsh 0.11.1 exposes
   `BackHandler.on("press", listener)` from `nsh/mobile` (dialogs handle back first,
   then listeners newest-first, first returning true handles, otherwise core sends
   `Command::Back` — innermost stack pops, else app exits). A consumer with a shell
   had no shell-level hook: pressing back with the drawer open exited the app
   instead of closing the drawer, and an app with in-page history had to wire its
   own listener in addition to the shell.

## What

### 1. Non-native drawer/overlay fallback is one opaque readable surface

- **`AppShell`**: when `!nativeGlass`, an open drawer's inner rail panel and its
  outer band (`sg-shell-drawer-band`, newly testable) both paint
  `nativeSidebarTint(true)` (the opaque composite tint the Mica drawer already
  used) with no `backdropFilter`; the band keeps its one fill and the single
  hairline+shade shadow, no duplicate translucent layer. While that opaque drawer
  is open, `useSidebarBlur` is forced to `"off"`, so no measurement handlers, ramp
  stacks or ramp base mount. Native and Mica drawers stay material-only/wash.
- **`NativeShell`**: the drawer's outer wrapper `native-drawer` stays clear (one
  surface only), the inner panel `native-drawer-sidebar` paints
  `nativeSidebarTint(true)` with no blur; ramps are forced off while that drawer
  is open.
- **`UnifiedShell`**: a narrow overlay sidebar on a non-native backend
  (`overlayOpaque = overlay() && !nativeGlass`) always paints `sidebarFill(true)`
  with no blur and ramps forced off (even on web/Android 31+ where the backend can
  blur) because it floats over the main content. Docked sidebars keep the existing
  web/Windows/Android-31+ translucent fill + blur + ramps; Linux/GTK, Android below
  API 31 and `nativeGlass={false}` docked sidebars paint the opaque tint without
  blur (no ramps base).
- **`progressive-blur.tsx`**: `backdropBlurAvailable()` now returns false for
  Android below API 31 (reads the API level from `platform.version`; unreadable or
  unset = 0 = fallback), keeps Linux/GTK and terminals as no-blur backends.
  `nativeMode()` and all ramp hosts inherit the truthful answer.
- **`shell-core.tsx`**: new internal `sidebarBlurCapable(explicitNativeGlass)` =
  `backdropBlurAvailable() && explicitNativeGlass !== false`; the three shells use
  it for the docked sidebar fill/blur and ramp-base decisions.
- Native macOS/Windows(Mica)/iOS paths, web docked fill/blur, the floating-canvas
  chrome and Mica opaque drawer branches are unchanged.

### 2. `onBack?: () => boolean` on all three shells

- `AppShellProps`, `NativeShellProps`, `UnifiedShellProps` gain
  `onBack?: () => boolean`.
- Each shell registers ONE `nsh/mobile` `BackHandler.on("press", listener)` in an
  `effect` (the returned stop function removes it on unmount). The listener:
  1. If the shell's own overlay is open (AppShell drawer, NativeShell drawer,
     UnifiedShell overlay sidebar), close it (`onCollapsedChange(true)` for
     UnifiedShell) and return `true` without calling `onBack`.
  2. Otherwise return `props.onBack?.() === true` — `false` or omitted lets the
     press fall through to nsh's default back (stack pop / app exit).
- Callback and overlay state are read at press time, so a consumer closure over a
  signal (`onBack={() => { if (route() !== "home") { route.set("home"); return true; } return false; }}`)
  sees current state. The phone More sheet is a native `Dialog` and takes back
  before listeners. iOS keeps listeners but never calls them on a device; desktop
  back actions route through the same root `BackPress` event.
- No new public export; only the optional prop on the three `*Props` types.

### Preview, tests and gates

- `src/sg/layout.test.ts`: drawer fallback assertions updated to the opaque fill;
  web/Linux drawer alpha 1; Android (headless API 0) drawer opaque, no ramps/base,
  `sg-shell-drawer-band` opaque; Android 31+ (mock `nsh.platform.version`) still
  opaque with no ramps.
- `src/sg/native-shell.test.tsx`: web/fallback drawer outer clear + inner opaque
  alpha 1; Android drawer opaque with no ramps/base; floating fallback drawer inner
  opaque.
- `src/sg/sidebar-blur.test.tsx`: Android below API 31 docked sidebars use the
  one-layer opaque ramp and opaque fill with no base; Android API 31+ docked sides
  keep the three-layer masked stack, translucent fill and base.
- `src/sg/intent.fixture.tsx` + `src/sg/intent.test.tsx` (same 6 test declarations;
  extended cases): all three shells' back routing — open overlay closes first and
  does not call `onBack`, `onBack` true handles (stack stays), `onBack` false falls
  through to the nested `NavStack` pop, UnifiedShell reports `onCollapsedChange`;
  Android AppShell with/without `onBack`.
- Full suite stays 715 tests / 77 files.
- `scripts/check-kit-contracts.mjs` rule (x): 14 probes + 20 self-test cases
  (640 → 660 self-checks) pin the Android API 31 gate, `sidebarBlurCapable`, the
  opaque overlay flags, ramp-off while open, `onBack`, the single `BackHandler`
  effect, the close-first branches and the opaque fill in every shell.
- Docs: `AGENTS.md` bullet + current-tree counts, `INTEGRATION.md` shared-contract
  line, next-release migration note and current counts; `research/platform-matrix-0.10.md`
  fallback rules note.

## Non-goals

- No Android real-host capture; verification is headless nsh 0.11.1 (plus existing
  web/Windows/macOS measured evidence unchanged).
- No new shell overlay APIs (e.g. closing a docked sidebar) and no routing of
  Escape on desktops beyond what nsh already sends to the root back event.
- No version bump or tag in this change (`sg-v2.9.13` stays current).

## Risks / limits

- On Android, `platform.version` is the API level string; a host that reports it
  empty/unreadable falls to the opaque fallback (conservative).
- Headless Android reports `platform.version` 0 unless mocked, so API 31+ tests
  mock the `nsh` platform module; real-device behaviour is documented-only.
- Optional `onBack` must be read at press time; the shells read `props.onBack`
  directly inside the listener closure (props are live in this runtime).
