# Change: SmallWindow native frosted-glass material follows the floating canvas and the whole window surface drags

Owner report (2026-12-28, exact): "还有一个问题，我试着使用 SmallWindow，我发现一些问题：
1. 这个 Window 的质感并不是我要求的原生的磨砂玻璃的质感，参考 AppShell+floatCanvas
2. 这个窗口在拖拽的时候，并不跟手"

On top of `sg-v2.9.13` + main's `fix-shell-android-back-fallback` (nsh 0.11.1 pinned;
Android is blur-less at every API level, longbridge/nsh#8715, and `SmallWindowTier` has
no `"android"` member). Public types are unchanged; the exported helper values and the
look change; no theme, motion, runtime or version change.

## Why

1. **Material mismatch.** `SmallWindow` had its own material tiers from the
   `sg-v2.2.0` design: macOS 26+ Liquid Glass (`glassEffect: "regular"` +
   `glassTintColor` 0.28/0.65, 0.56/0.66 wash, inactive-opaque), macOS < 26
   `underWindowBackground` + 0.80 wash + 28 pt fallback blur, Windows Acrylic
   0.84 wash, Mica 0.86 prototype wash, iOS 0.80/0.78 wash, web 0.80 wash. The
   Owner's reference for native frosted glass is the `AppShell` floating canvas
   (`FloatingChromeLayer`/`floatingChromeStyle()` in `src/sg/shell-core.tsx`),
   which on macOS is the system `sidebar` `NSVisualEffectView` behind the
   transparent window (`macos={{ backdrop: { material: "sidebar", blending:
   "behindWindow" } }}`) with **no app wash, no per-view blur and no
   `glassEffect`** (active is the host default, no `state` field), Windows
   Acrylic is a per-view host blur via `chromeWindowsBlur(false)` with no wash,
   Mica is the shared 40% `floatingWindowChrome()` wash with no per-view blur,
   iOS is `backdropMaterial: "regular"` + positive `BLUR.pane` with no wash, and
   web is the shared 78% `floatingChrome()` wash + `BLUR.pane` (Android is the
   opaque fallback at every API level, nsh#8715). The in-app Preview specimen
   also could not show behind-window material at all, because the main window's
   content sits over it.
2. **Drag does not follow the hand.** Only the 44 pt top band
   (`small-window-top`) and the 48 pt bottom header (`small-window-header`)
   carried `desktop={{ windowDrag: true }}`; the material frame, face card,
   body and bottom glass band were not drag regions, so pressing most of the
   window did nothing. In addition the root frame finish carried masked wide
   outer drop-shadow layers (`0 24px 60px -18px`, `0 6px 16px -6px`, plus
   non-inset `0 0 0 1px`/`0 1px 2px`): the root fills its host window, so an
   outer layer sits outside the window bounds where nsh pushes outside drawing
   to a child container (the host window owns its shadow), and nsh `visual.rs`
   notes that masked outer shadow layers are re-composited/re-blurred by the
   window server for every frame the window moves, adding per-frame cost while
   dragging.

## What changes

- **`src/sg/small-window.tsx`**
  - `smallWindowMaterial()` tiers match the floating canvas:
    `mac26`/`macpre` → `washAlpha: 0`, `tintAlpha: 0`, `glassEffect: undefined`,
    no blur, `usesGlassEffect: false`; `windows-acrylic` → `washAlpha: 0`,
    `windowsBlur: true`, no blur; `windows-mica` → `washAlpha: 0.4`, no blur;
    `ios` → `washAlpha: 0`, `blur: BLUR.pane` (26, 180); `web` →
    `washAlpha: 0.78`, `blur: BLUR.pane` (no dark fork); `fallback` (Android at
    every API level, Linux/GTK, terminals, `nativeGlass={false}`) →
    `washAlpha: 1`, `opaque: true`, no blur.
  - `smallWindowWash()` returns `transparent` when `washAlpha <= 0` and the
    opaque `background` on the fallback; `smallWindowTint()` stays exported and
    always returns `undefined` (compat); `glassEffect`/`usesGlassEffect` fields
    stay in the type for compatibility and are always `undefined`/`false`.
  - `windowFrameStyle()` no longer takes `inactive` (the macOS 26
    inactive-opaque rule is dropped with the Liquid Glass tier); it sets no
    `backgroundColor` on native materials, the wash where `washAlpha > 0`,
    `blurStyle(material.blur)` where a blur applies, and opaque `background`
    on the fallback. Blur/glassEffect stay gated through
    `blurStyle`/`liveBlurBlocked()`.
  - `hostProps()` emits `macos={{ backdrop: { material: "sidebar", blending:
    "behindWindow" } }}` for both macOS tiers (no `state` field — active is the
    nsh default, as in `floatingChromeStyle()`), `windows:
    chromeWindowsBlur(false)` on Windows Acrylic and
    `ios={{ backdropMaterial: "regular" }}` on iOS.
  - Additive `windowDrag?: boolean` prop (default `true`) through the reactive
    accessor `const windowDrag = (): boolean => props.windowDrag !== false;`;
    both the top/whole and bottom root `View`s carry
    `desktop={{ windowDrag: windowDrag() }}`; the band/header no longer carry
    their own markers; the Windows caption wrapper `small-window-controls-wrap`
    carries `desktop={{ windowDrag: false }}` so pressing a `windowControl`
    button never drags the window. nsh's `window_drag` walk stops at `Input`,
    press/touch handlers, so interactive controls stay live. An in-app host
    embedding the layout passes `windowDrag={false}`.
  - Unused `type ColorValue` import removed; header/comments updated to the new
    material recipes, the inset-only frame exception and the drag contract.
- **`src/sg/materials.ts`**
  - `smallWindowFrameSurface()` is inset-only: `inset 0 1px 0 glass-rim`,
    `inset 0 0 0 1px glass-inner`, `inset 0 -1px 0 popover-under` at
    `corners(R.floating)`; the outer edge/contact/shade/lift layers are
    removed. The comment records the full-window-root exception: the host
    window owns its shadow, an outer layer sits at the window bounds (nsh moves
    outside drawing to a child container), and macOS re-blurred the masked
    shadow per drag frame.
- **Preview (`src/preview/specimens/shell.tsx`, locales, `panel.test.tsx`)**
  - The in-app `SmallWindow` specimen passes `windowDrag={false}` (it is
    content, not a native window).
  - On desktop hosts it offers `Open as a native window`
    (`catalog.spec.smallWindow.openNative`, en + zh-CN): `Window.open` with
    `smallWindowWindow()`, `id: "sg-small-window-preview"`, 420 × 392 top /
    372 bottom, `testID` `preview-small-window-native-view`, so behind-window
    material and drag can be judged in a real window. `Window.open` does not
    inherit `nsh.json` window options (a fresh Normal window is opaque), so the
    bottom variant also passes `transparent: true` so its exposed glass band
    can show the desktop material. The native window always shows the login
    body (the Preview `error` state is the in-app specimen's, not a
    native-window state — noted as a known limit, not changed here).
  - `src/preview/panel.test.tsx` extends the live test (headless macOS):
    open `App.tsx`, navigate to SmallWindow, press `Open as a native window`
    for the top variant (420 × 392) and the bottom variant (420 × 372), assert
    the opened window size and that the native view shows, then close it.
- **Tests (`src/sg/small-window.test.tsx`, 24 tests; total 715 / 77 unchanged)**
  - Tier/material/wash/tint assertions updated to the floating-canvas values
    (Android fallback opaque, no blur; web 0.78 + `BLUR.pane`; iOS no wash;
    Mica 0.4; native materials 0).
  - macOS 26+/15 root test: no app `backgroundColor` in light, dark and
    inactive; no opaque inactive swap; corners kept.
  - Root corners test: root `boxShadow` is 3 layers, all inset, blur 0.
- **Contract gate (`scripts/check-kit-contracts.mjs`, rule (h), 676 → 691 self-checks)**
  - Pins: `sidebar` `behindWindow` host material for both macOS tiers, rejects
    `underWindowBackground`/`glassEffect: "regular"`/`glassTintColor`, empty
    compat fields, no `android` tier in `smallWindowMaterial`, iOS
    `backdropMaterial: "regular"` + `BLUR.pane`, web 0.78 + `BLUR.pane` (no
    dark fork), Mica 0.4, fallback opaque no blur, existing Android-fallback
    rule (x) probes kept, `titleBar()`/`windowState()` reads,
    `smallWindowBand()`, reactive
    `const windowDrag = (): boolean => props.windowDrag !== false;`,
    `desktop={{ windowDrag: windowDrag() }}` on both roots, no band-only
    `windowDrag: true`, caption wrapper
    `testID="small-window-controls-wrap" desktop={{ windowDrag: false }}`,
    `smallWindowFrameSurface` inset-only (`glass-rim`/`popover-under`, no wide
    outer shade/ring), Preview specimen `windowDrag={false}` and bottom
    `transparent: true`. Self-test cases updated (691 checks).
- **Docs**: `AGENTS.md` (SmallWindow bullet + current-tree bullet + rule (h)
  summary + 691 counts), `INTEGRATION.md` (inventory/matrix, material tier
  table, host `<Window>` wiring, drag region, surface recipes + frame
  exception, Preview, verification boundary, pins and next-release migration
  note with the helper-value behavioural change), `research/platform-matrix-0.10.md`
  (SmallWindow material/drag note, inset-only bounds wording, upstream limit),
  `design-system/solid-glass.md` (stale small-window fill/blur rows marked as
  prototype values vs. the kit's floating-canvas recipes),
  `src/sg/small-window-light.fixture.tsx` comment.

## Non-goals

- No theme token, `MOTION`, `SG_VERSION`, `nsh.json`, `SmallWindowTier` member
  or runtime pin change; no new component, Preview entry or public type export;
  `smallWindowWindow()` host attributes are unchanged (`bottom` keeps
  `titleBar: { style: "hidden", controls: "app" }`, `nativeGlass={false}` keeps
  the platform window).
- No change to `smallWindowFaceSurface()` or the face card.

## Limits

- Verification is headless (pure helpers, `viewStyle`, the native-window
  open/close test for top and bottom). Real-host macOS drag could not be
  measured here: the screen was locked (no pointer delivery), `nsh test`'s
  `app.drag` does not move windows (#2274) and synthetic CGEvent probes could
  not move a window; a window-only capture of the in-app specimen was taken
  earlier (`/tmp/sg-probe-sw.png`) but cannot show behind-window material.
- The Preview native window always shows the login body (variant structure
  only); the native-window `error` face is a follow-up, not a blocker.
- Upstream nsh 0.11.1 does not include the macOS late-press drag catch-up fix
  (#8527, only on an unmerged `agent/T-17490-window-drag-catch-up` branch): a
  press that lands while the main thread is busy can still start the drag from
  the current pointer position. The whole-surface drag region and inset-only
  finish are what sg can fix; nsh's 3 pt slop and `performWindowDragWithEvent`
  are the runtime's.
