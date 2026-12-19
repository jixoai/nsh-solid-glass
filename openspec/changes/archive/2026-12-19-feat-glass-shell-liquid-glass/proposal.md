# Proposal: glass shell, liquid controls and sidebar progressive blur

## Why

The Owner opened three linked P1 requests on 2026-12-19 for a more modern
native desktop language:

- **#57** — the two public layouts still read as separate opaque regions: a top
  bar, a left rail/sidebar and a content column. The requested language is a
  full-window translucent chrome with the content floating as one large,
  high-opacity rounded card, plus optional desktop-only bottom and right
  panel/canvas slots.
- **#58** — there is no Liquid Glass button or expandable Liquid Glass menu.
  nsh 0.10.1 now exposes a real native `glassEffect`; the controls should use
  it where it exists and fall back to the existing Solid Glass controls on
  Windows and unsupported backends, with an honest, opt-in web path.
- **#59** — both layouts already use `src/sg/progressive-blur.tsx` above the
  dock and the phone bottom bar, but the left sidebar/rail has no progressive
  edge blur. It should be on by default only when the sidebar content actually
  overflows or scrolls, with an opt-out and truthful fallbacks.

The Owner's direction is explicit: restrained Liquid Glass/glassmorphism, live
native UI only, no fake glass, backward compatibility for existing consumers,
and `sg-v1.5.0` after `sg-v1.4.0`. The research that supports this proposal is
`research/liquid-glass.md` (reference study, nsh 0.10.1 audit, fallback matrix,
API shape, risks and evidence plan).

## What changes

### 1. Glass shell — opt-in floating canvas (#57)

Add to `AppShell` and `NativeShell` (same names, same semantics):

```ts
floatingCanvas?: boolean;          // default false — the classic shell is unchanged
floatingPanels?: FloatingPanels;   // default undefined — no panel slots exist

export type FloatingPanels = {
  bottom?: JSX.Element;
  right?: JSX.Element;
  bottomHeight?: number;           // default 200
  rightWidth?: number;             // default 300
  collapseBelow?: number;          // default 1100
};
```

When `floatingCanvas` is on:

- one full-window chrome layer carries the platform material (macOS/Windows/
  iOS) or a derived token tint + blur (web/Windows fallback, Android) or an
  opaque tint (Linux/GPUI/TUI); the top bar, rail/sidebar and nav strip are
  transparent over it, so the top and left read as one chrome;
- one floating content card (`floatingSurface()`, `R.floating = 18`) is inset
  from the chrome, clipped, and carries the page scroll, ambient light and the
  existing status dock/status bar inside its bottom edge;
- optional bottom/right slots render inside the card as app-drawn panes
  (`floatingPanel()`), only when the consumer passes them, only on a desktop at
  or above `collapseBelow`; below that they are not mounted and the page takes
  the space.

The classic layout (default) keeps its current structure, testIDs, fills,
drawer, mobile bar, safe-area and `nativeGlass` semantics unchanged. No theme
token changes: the new surfaces are derived from `card`, `background`,
`glass-*`, `border` and the existing `pane()`/`panel()` recipes.

### 2. Liquid controls — `LiquidButton` and `LiquidMenu` (#58)

Add `src/sg/kit/liquid.tsx` and export it through `src/sg/index.ts`:

- **`LiquidButton`** — a capsule (or rounded) `nsh/base` button. On iOS 26+,
  macOS 26+ and Android 13+ it draws the native `glassEffect` material with a
  theme tint; on iOS 26/macOS 27/Android 13+ it uses `interactive` so the
  platform swells/highlights under the press. Everywhere else it returns the
  existing Solid Glass `Button` (Windows, Linux, older Apple/Android, GPUI, TUI,
  web without opt-in). No fake glass, no shader on Windows/Linux.
- **`LiquidMenu`** — an expandable menu built on `nsh/base` `Menu`, so
  placement, dismissal, focus, keyboard and ARIA stay native. The popup is a
  `liquidPopover()` surface; `expand` derives `transformOrigin` from
  `placement`/`align` so it grows from the trigger. On unsupported backends it
  returns the existing `DropdownMenu`. There is no neck/morph; that limitation
  is documented.
- **Web opt-in:** `webGlass?: "off" | "css" | "shader"`, default `"off"`.
  `"css"` is a blur + Canvas specular/hairline surface with no refraction;
  `"shader"` is a `ShaderEffect` using `sample_backdrop` for edge refraction,
  only when `shadersAvailable()` is true and the measured probe passes. The
  Canvas/backdrop path remains the fallback; shaders are never used for a
  full window.
- **Helper:** `liquidTier()` returns `interactive` / `material` / `shader` /
  `css` / `fallback` from `platform.os`, `platform.version` and the opt-in
  flags. `glass: "off"` forces the fallback (the GPUI escape hatch, like
  `nativeGlass={false}`).
- **A11y, motion, theme:** real button/menu roles, labels required for icon-only
  buttons, native keyboard/type-ahead, focus ring, reduced-motion removes
  press travel/expansion, tokens only (no hex, no new theme token).

### 3. Sidebar progressive blur (#59)

Add to both layouts:

```ts
sidebarBlur?: "auto" | "always" | "off";  // default "auto"
sidebarBlurHeight?: number;               // default 18
sidebarBlurMode?: PBMode;                 // default nativeMode(); GPUI passes "fallback"
```

`auto` measures the sidebar viewport and nav content through `onLayout` and
`onScroll`: zero ramps when the content fits, a bottom ramp at the top of an
overflowing list, a top ramp after scrolling, and no ramp at the corresponding
end (1 pt hysteresis). `always` forces both; `off` removes the ramp and the
measurement. The ramps use the existing masked `backdropFilter` stack (three
layers), add no app fill, and keep the native sidebar material untouched. On
Linux/GTK, GPUI and TUI the existing opaque `fallbackRows` tint is used; the
ramp is static under reduced motion. A pure `sidebarRampFor()` helper makes the
decision testable.

### 4. Derived materials, preview, docs and gates

- Add `R.floating`, `FLOATING_INSET`, `FLOATING_COMPACT_INSET`,
  `FLOATING_PANEL_GAP`, `floatingSurface()`, `floatingChrome()`,
  `floatingPanel()`, `liquidControl()`, `liquidPopover()`.
- Add manifest entries and live specimens for `LiquidButton` and `LiquidMenu`;
  add `floating` variants to the `AppShell`/`NativeShell` specimens; add
  sidebar short/long/auto/off states.
- Update `INTEGRATION.md` (public API, fallback matrix, migration), README,
  AGENTS, the Platform/Layout pages and `locales/*.yml`.
- Extend the existing gates: `check-kit-coverage` (new exports),
  `check-corners` (new surfaces), `check-motion` (new transitions use
  `motion()`), `check-i18n` (new preview copy). If a new contract is
  enforcement-worthy, extend `check-kit-contracts.mjs` with self-test probes
  rather than adding an ad-hoc script.
- Target release: `sg-v1.5.0`, after `sg-v1.4.0`. This change does not bump
  `src/sg/version.ts`, `nsh.json` or a tag; the release slice does.

## Non-goals

- Copying reference code, GLSL/WGSL, CSS, SVG filters, artwork or assets; no
  npm dependency on either reference.
- A WebGL scene, worker or DOM-capture engine; a full-window shader; or a
  custom menu keyboard implementation.
- A shader "liquid" look on Windows or Linux; those stay Solid Glass.
- Chromatic aberration, luma-adaptive label tone or a physical neck/morph.
- Changing the nav contract, the theme tokens, the default layout, the existing
  exports or the pinned nsh version.
- Claiming Windows/Linux/iOS/Android/GPUI/TUI as verified from this host.

## Impact

- **Public layer:** additive props on `src/sg/layout.tsx` and
  `src/sg/native-shell.tsx`; new `src/sg/kit/liquid.tsx`; additive helpers in
  `src/sg/materials.ts`, `src/sg/progressive-blur.tsx` (or `window.ts`) and
  `src/sg/index.ts`. No changes to `theme/solid-glass.json`.
- **Demo layer:** preview manifest/registry/specimens, Layout and Platform
  pages, locale keys, tests, evidence captures.
- **Consumers:** existing pins keep the classic layout and the current
  `Button`/`DropdownMenu`; `floatingCanvas`, `floatingPanels` and `sidebarBlur`
  are optional. `LiquidButton`/`LiquidMenu` are new exports covered by the kit
  gate.
- **Risk:** native glass quality varies by OS; `glassEffect` has no support
  accessor; interactive clips content; web shaders are opt-in and unproven until
  a probe; full-window blur and ten sidebar layers have a cost. Mitigations and
  the evidence plan are in `research/liquid-glass.md` §7–§8.

## Success criteria

1. Classic `AppShell`/`NativeShell` render unchanged (structure, testIDs,
   transparency, fills, safe areas, drawer/mobile) with the new props absent.
2. `floatingCanvas` renders the one-chrome + one-card language in both layouts;
   `floatingPanels` is absent by default, mounts only on a wide desktop, and
   unmounts cleanly below `collapseBelow`.
3. `LiquidButton`/`LiquidMenu` use native `glassEffect` on iOS 26+/macOS 26+/
   Android 13+ with `interactive` on the supporting versions, and return the
   existing Solid Glass controls on Windows/Linux/older/GPUI/TUI. Web is Solid
   Glass by default; `webGlass` is explicit and performance-aware.
4. `sidebarBlur="auto"` mounts no ramp when the sidebar fits, mounts the right
   ramp at the right edge when it overflows, and is opt-out/always-capable;
   native material remains untouched and fallback modes are truthful.
5. Reduced motion, keyboard, screen-reader labels and light/dark are covered by
   tests; no hard-coded hex or new theme token.
6. All gates green; macOS 27 and web screenshots captured and reviewed;
   Windows/Linux/iOS/Android/GPUI/TUI documented only; independent review
   completed; `sg-v1.5.0` tagged after `sg-v1.4.0`.

## Open questions

The eight questions in `research/liquid-glass.md` §10 need Owner decisions
before implementation: panel placement, floating default, chrome extent,
Windows/web tier, menu name, clear material exposure, and the v1.4.0/v1.5.0
sequence.
