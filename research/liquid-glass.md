# Liquid Glass on nsh 0.11.1 — reference study, native feasibility and API design

Research for Owner issues [#57], [#58] and [#59] (2026-12-19). This note is a
design input, not a shipped feature: no production code, theme token, version or
tag changes are included. It studies two public Liquid Glass references, audits
what nsh 0.11.1 really draws, and proposes the exact public API, materials and
fallback matrix that the OpenSpec change `feat-glass-shell-liquid-glass` will
implement for `sg-v1.5.0`.

## 0. Method and evidence boundary

- **Runtime authority:** the installed types under `.nsh/types/nsh/` for
  `nsh 0.11.1 (9b9260c)`, as pinned by this repository. The study was written
  against 0.10.1; the `glassEffect`/`glassTintColor` surface and its accessors are
  unchanged in 0.11.0–0.11.1. `nsh build` remains the compile authority; no probe app was
  built for this note.
- **Host:** macOS 27.2.1 (Darwin 27.2.0) is this note's host; macOS, Windows 11
  and web have since been measured on real hosts (`research/platform-matrix-0.10.md`).
  Linux/GTK, iOS, Android, GPUI and TUI are **documented only** here; nothing in
  their rows is claimed as measured.
- **References:** read through public docs, the public README and the public
  licence files. No package was installed, no script was downloaded or run, and
  no reference source file was copied.
- **Neutrality:** no consumer or private-repository identifiers are used below.

## 1. The two references

### 1.1 Liquid Glass UI — `liquidglass.onemorethink.dev`

A React 19 + Tailwind v4 component set distributed through a shadcn registry
(no npm package; the docs say to copy files). The glass is drawn by a
zero-dependency WebGL2 engine; keyboard, focus, forms and ARIA come from a
separate UI SDK, so the controls stay real DOM and the glass canvas sits behind
them.

**Visual model**

- One shared WebGL2 context draws every glass surface on the page, then copies
  each result into that surface's own 2D canvas. This avoids the browser's
  WebGL-context limit on a page with many pieces of glass.
- The GLSL lens paints tinted glass, a 1 px border, a frosted resting state, an
  optional gooey droplet and an optional frosted blur.
- **Refraction is real:** the page behind each piece is painted into a texture
  and bent by the shader, so lines behind a button visibly curve under its rim.
  The Button demo exposes `refraction: 44`; the value is a demo control, not a
  documented physical unit.
- **The rim mirrors its surroundings.** A colourful neighbour appears on the
  side of the rim facing it. The engine fades a rim colour change over roughly
  half a second (`MIRROR.fade`).
- Materials are `clear` (bends the page; optional tint 0–1, default 0.6) and
  `tinted` (takes the background colour). Glass buttons have sizes 32/40/48/64
  px in the demo (`sm`/`md`/`lg`/`xl`).

**Interaction**

- Button is the "Press" verb: it **swells under the pointer** and bends the
  page behind it. A press runs spring phases — press, pull, stretch, release —
  and the button follows a held drag slightly (`pull` defaults to `true`).
- Two pulled-together buttons melt into one body; the shadow stops at the
  pre-pull boundary.
- A label or icon change resolves letter by letter out of blur, and an icon
  rises as one piece; `tempo` is `default` (about 400 ms) or `quick` (250 ms).
- The dropdown menu is explicitly **expandable**: by default the list swells
  out of the whole trigger, the neck between trigger and list stretches and
  snaps, and items arrive one after another; closing plays it backwards.
  `over="center"` makes the button unfold into a menu with the button in its
  middle; `over="edge"` grows the menu from the button's own edge; `from`
  chooses top or bottom. `sideOffset` (12 by default) is the gap where the neck
  stretches. The trigger's clear glass needs something behind it to bend.
- Menus are WAI-ARIA menu buttons: arrow keys, Home/End, type-ahead, Enter,
  Escape and focus return are expected. Icon-only triggers need an `aria-label`.
- The Menu is meant for a few actions on one item, not as a persistent
  selection control; the docs warn that many stretching menus on one screen are
  noise.

**Performance and fallback**

- The render loop runs only while a spring moves, a surface is dirty, or the
  pointer light changes; at rest it stops. Off-screen surfaces are not drawn,
  and frames identical to the current canvas are skipped.
- Slider, Switch and Checkbox are the exception that keeps a second WebGL
  context.
- **WebGL2 is required.** Without it, or before the first frame, a component
  keeps its plain CSS look — never a blank box.
- With reduced motion, springs stop, the badge text stops animating, label/icon
  swaps do not play, and changes fade over 150 ms rather than jump.

**Licensing:** MIT, copyright Bilal Abdullah Gürşen. The project asks users to
copy files verbatim; that is **not** the route for this repository. We study
behaviour only.

### 1.2 Glass-HQ — `glassapp.dev/liquid-glass`

An MIT-licensed (copyright Glass HQ) React/web/Electron kit. Its glass is drawn
by one WebGL2 renderer in a **web worker**; the page is captured into a display
list and repainted on the GPU. Content stays real DOM; the glass is a canvas
behind it. This avoids `backdrop-filter` and SVG filters so Chrome, Safari,
Firefox and Electron look the same.

**Visual model (documented README values)**

- **Refraction:** within 15 px of the edge the backdrop is pulled inward by as
  much as one third of the corner radius, with falloff at the 2.5th power of
  depth.
- **Frost:** regular glass applies a σ 10 px Gaussian and a milky tone so text
  stays legible.
- **Specular rim:** light comes from directly above; two thin specular rims sit
  on a 1.2 px bevel, with top and bottom sheen, faint flank shading and a
  hairline just outside the edge.
- **Chromatic aberration:** on clear glass, red and blue split by 22% of the
  inward pull.
- **Corners:** continuous "squircle" corners by default, reaching about 1.8 r
  along each edge.
- **Readability adaptation:** the GPU measures mean luma, contrast and detail
  behind each surface. Small regular glass flips between light and dark with
  hysteresis and a 0.3 s cross-fade; clear glass dims bright content and labels
  switch tone.

**API shape (the part worth borrowing as a vocabulary)**

- `material`: `regular` (frosted and toned) or `clear` (sharp backdrop, rim
  only).
- `floating`: for menus, popovers and dialogs; a panel look with a deeper
  shadow.
- `tintAmount`: scene-level for regular glass — `clear`, `default` (0.5),
  `tinted`, or a number 0–1; it moves frost from about σ 6 to σ 14 px and
  changes milkiness.
- `specular`: off by default; highlights turn toward the pointer or device
  tilt.
- `radius`: `capsule`, a number, or four values.
- Other options: `appearance`, `tint`, `smoothing`, `labelsInGlass`, `bleed`,
  `adaptive`, `backdrop`, `telemetry`.
- Components: `GlassScene`, `GlassSurface`, `GlassButton`, `GlassHighlight`,
  toolbar/button/separator/spacer, tab bar/tab, segmented control, menu family,
  context menu, switch, slider, colour picker, `GlassGroup` and
  `GlassProgressiveBlur`.
- `GlassGroup` melts nearby surfaces into one piece at a default spacing of
  7.33 px.
- `GlassProgressiveBlur` is made of five `backdrop-filter` layers — the same
  idea as this repository's `ProgressiveBlur` stack (now MagicUI band masks).

**Interaction**

- A button grows under the pointer and springs back.
- A menu **morphs out of its button and back**; a tab bar's selection lifts into
  a draggable lens; switch/slider/colour-picker thumbs lift into a lens while
  held.

**Performance and support**

- WebGL2 in workers, `OffscreenCanvas` and `transferControlToOffscreen()` are
  required. Supported: Chrome/Edge 111+, Safari 17+ (macOS, iOS, iPadOS),
  Firefox 117+ and comparable Electron; frames run at display rate, including
  120 Hz in iOS Safari.
- If required APIs are missing or the GPU context fails, surfaces fall back to a
  translucent CSS background (`data-lg-fallback`) and the reason is reported in
  `scene.error`.
- Not supported under glass: iframes, cross-origin images without CORS, CSS
  filters, blend modes, masks, inset shadows, `backdrop-filter` on content and
  3D perspective.
- Reduced motion removes springs and stretch.
- Bundle: about 10 KB gzip React entry and about 70 KB gzip engine in three
  lazy chunks.

### 1.3 What to keep, what not to copy

**Keep as design patterns**

1. **Edge-local optics.** Refraction belongs within roughly 15 px of the rim;
   the face stays readable and is not a gradient.
2. **The finish is at the edge.** A top specular rim, a hairline just outside
   the edge, a contact shadow and a deeper ambient shadow. This is already the
   four Solid Glass rules; Liquid Glass adds the rim highlight and a slight
   inward pull.
3. **Capsule controls and a floating content surface.** A capsule button and a
   large, high-opacity, rounded content card with a small inset margin and a
   soft shadow are the visual grammar the Owner asked for.
4. **Press swell and menu growth.** A press may deform and spring back; a menu
   may grow from its trigger rather than appear from nowhere.
5. **One popup at a time, one shared scene.** Glass is expensive; do not carpet
   the UI with it.
6. **Honest fallback.** Plain CSS/Solid Glass when the effect cannot be drawn —
   never a blank or a fake glass claim.
7. **Real controls.** Native buttons and menus own focus, keyboard and ARIA;
   decorative glass is hidden from assistive technology.
8. **Idle pause and reduced motion.** Stop work when nothing moves; reduced
   motion removes springs and stretch.

**Do not copy**

- No GLSL/TS/CSS source, SVG displacement maps, logos, screenshots or demo
  assets from either project.
- No WebGL scene, worker, OffscreenCanvas pipeline or DOM capture engine in this
  native app. nsh draws its own views.
- No per-frame CPU simulation of refraction. The native `glassEffect` or, on an
  opt-in web path, a WGSL `ShaderEffect` is the only justified route.
- No chromatic aberration or luma-adaptive tone in v1. Both are visually loud,
  and nsh exposes no system luma sampler; the theme tokens are the contract.
- No "neck" morph on Apple. nsh's native menu has no built-in neck/morph, and a
  connected neck would need a custom overlay; a scale/translate from the trigger
  is the honest approximation.

### 1.4 Licensing and attribution caution

Both references are MIT. MIT permits reuse with the copyright and permission
notice, but this repository's rule is stricter and simpler: **study the
patterns, write an independent implementation, copy no code or assets.** The
two references disagree on details (WebGL in a worker vs shared context, luma
adaptation vs tokens, `capsule` vs numeric radius), so copying either would also
import choices that do not fit a native nsh app.

- Record both sources and their licences here and in the eventual kit docs.
- Do not vendor either package, add it as a dependency, or copy its shaders.
- Do not ship reference screenshots, logos or sample artwork in `assets/`.
- "Liquid Glass" is Apple's design term; use it descriptively in docs and API
  names (`LiquidButton`, `LiquidMenu`) with no Apple affiliation or asset.
- If a later implementation is derived from a specific numeric recipe in a
  reference (for example a 15 px edge reach), document it as an observation and
  re-derive the value against this theme.

## 2. What nsh 0.11.1 actually provides

### 2.1 Native material: `glassEffect`

`ViewStyle` in `.nsh/types/nsh/types.d.ts` includes:

```ts
glassEffect?: "none" | "regular" | "clear" | "regular interactive" | "clear interactive";
glassTintColor?: ColorValue;
```

The type documentation is explicit:

- Drawn on **iOS 26+**, **macOS 26+**, and as a matching glass material on
  **Android 13+**. Everywhere else the view's `backdropFilter` is drawn as
  before, so a glass view must carry a blur fallback.
- `interactive` lets the glass **react to presses**: it swells and highlights
  under the finger or pointer, and clips its content to the glass shape
  regardless of `overflow`. It is supported on **iOS 26, macOS 27 and Android
  13+**; on macOS 26 it is the plain material.
- `glassTintColor` tints the material on iOS 26, macOS 26 and Android 13+; `null`
  is the system default. A transparent colour is an explicit tint, not a reset.
  It has no effect without glass; the blur fallback is unchanged.

There is **no `glassEffect` availability accessor** in 0.11.1. The only
truthful gate is `platform.os` + `platform.version` (macOS/iOS OS version)
plus an explicit opt-out for embedding hosts. This is the same boundary style
as `systemGlassAvailable()` and `nativeMode()`. Android is never given a
native tier: `glassEffect` (and `backdropFilter`) there allocates hundreds of
MB of native heap on nsh 0.11.1 release builds (longbridge/nsh#8715), so
`liquidTier()` returns `"fallback"` at every Android API level until nsh fixes
it and the pin moves.

### 2.2 Blur, masks and materials

- `backdropFilter` and `maskImage` are CSS-shaped native style props. A masked
  `backdropFilter` draws the blur alone, at its exact radius, on iOS and macOS;
  web and Windows draw the same stack as CSS; Android draws no backdrop blur or
  glass at any API level in nsh 0.11.1 (longbridge/nsh#8715: native heap leak);
  Linux/GTK draws no backdrop blur; GPUI draws neither backdrop nor mask.
- macOS also has `macos={{ backdrop: { material, blending, state } }}` with
  `NSVisualEffectView` materials (`titlebar`, `sidebar`, `windowBackground`,
  `underWindowBackground`, `hudWindow`, …). `behindWindow` needs a transparent
  window. Windows has `windows={{ backdrop: { material: "blur" } }}` (Windows
  11 + transparent window). iOS has `backdropMaterial`
  (`ultraThin`/`thin`/`regular`/`thick`/`chrome`) paired with a positive
  `backdropFilter` radius.

### 2.2.1 macOS masked-blur sampling (measured 2026-12-28)

nsh 0.11.1 (`9b9260c`, the pinned tag) draws a masked `backdropFilter` as
`PlainBlur`: an `NSVisualEffectView` with the default popover material,
`withinWindow` blending and `active` state whose private `CABackdropLayer`
keeps only its `gaussianBlur` filter, with `inputRadius` set from the CSS blur
radius (nsh passes the point value without multiplying by the backing scale;
`crates/nsh-platform-macos/src/visual.rs`: `PlainBlur` 205–277,
`strip_material` 364–409, `set_backdrop` 1426–1550 (Plain arm 1456–1460),
`new_backdrop` 1554–1633 (Plain arm 1580–1597); material defaults are
`popover`/`withinWindow`/`active` in `crates/nsh-core/src/effects.rs`
1151–1238 (struct 1168–1177; `Popover` 1192–1193, `WithinWindow` 1220–1221,
`Active` 1234–1235). The radius is applied; whether
Core Animation treats `inputRadius` in points or device pixels changes the
strength, not the sampling defect below.

A layer-tree probe on a real macOS 27.2.1 host at backing scale 2.0,
reproducing `PlainBlur`'s configuration (popover, withinWindow, active;
`gaussianBlur` only; radius 24), measured:

- `CABackdropLayer.scale = 0.125`, `contentsScale = 1.0`, while the window's
  backing scale is 2.0. Every `NSVisualEffectView` material measured
  (popover, sidebar, hudWindow, menu, underWindowBackground, titlebar) had
  the same 0.125 backdrop scale; their filters were the material's usual
  `sdrNormalize` + `gaussianBlur r=30` + `colorSaturate`, except titlebar
  (`sdrNormalize` + `gaussianBlur r=30` only) and `gaussianBlur 2` variants
  on sidebar/underWindowBackground. The probe window was never ordered
  front; a re-measure on a shown window gave the same 0.125.
- After reproducing nsh's strip and radius write the scale is still 0.125
  (`filters=[gaussianBlur r=24]`).
- Setting the private `scale` key to `window.backingScaleFactor` (2.0) takes
  effect and survives a layout pass (`scale = 2`); `contentsScale` stays 1.0.

The backdrop is therefore sampled far below device resolution and upscaled,
which is the Owner-reported "very low sampling / low-resolution blur"
(2026-12-28). The radius, the number of layers, the MagicUI band masks and
`maxBlur` cannot raise that sampling; they only shape a blur computed from
the low-resolution backdrop. `macos={{ backdrop }}` uses the same
`NSVisualEffectView` backdrop (same measured 0.125 scale) and adds the
material's tint; `glassEffect` is `NSGlassEffectView` with its own
SwiftUI/SDF layers, not a masked, radius-controlled progressive blur.

This is nsh/AppKit-side: no public `ViewStyle` property or sg component can
reach the backdrop layer's scale. The retina fix used by VariableBlur (an
iOS/UIKit reference: `UIVisualEffectView`,
`window.traitCollection.displayScale`) is
the same private key — `backdropLayer.setValue(window.traitCollection.displayScale,
forKey: "scale")` in `didMoveToWindow`, whose comment calls it the fix for
"visible pixelization at unblurred edge"
(`nikstar/VariableBlur`, `Sources/VariableBlur/VariableBlur.swift`); the macOS
equivalent is `window.backingScaleFactor`. The
smallest correct nsh change is in `PlainBlur`: set the backdrop layer's
`scale` to the window's backing scale and re-apply it when the window or
backing changes, then check whether `inputRadius` must be multiplied by that
scale. No pixel capture was taken (the Owner may be using the screen); the
numbers above are in-process layer-tree measurements.

### 2.3 Shaders and Canvas

- `ShaderEffect` is a GPU view whose WGSL `shade` reads its children with
  `sample_content(uv)` and **what is behind the view with `sample_backdrop(uv)`**.
  It also reads `nsh.progress` (a number or animated value) and `maxSampleOffset`.
  This is the only native hook that can implement real refraction of live
  content without a browser: sample the backdrop, pull it inward near the rim,
  add a specular rim, draw the result.
- `Shader` fills its own box but cannot sample the backdrop. Use
  `ShaderEffect`, not `Shader`, for a lens.
- `shadersAvailable()` is false where the platform was built without a renderer
  or draws in a terminal's cells. Elsewhere it is true until the first shader
  mounts on a machine without a GPU (WebGL 2 in a browser), then false for good.
  Always keep a Canvas/backdrop fallback.
- Shader caveats from the existing effects research: one draw per display frame
  and only while something changes; a shader over 4096 px per side is drawn at a
  lower scale; source limit is 64 KiB; `paused` still redraws on uniform or size
  changes.
- `Canvas` 2D records a picture on every backend, including braille in a TUI.
  It cannot sample the backdrop, so it is a **rim/specular/highlight overlay**,
  not a refraction engine. Text and some path operations are approximated on
  GPUI.
- Web shaders run on WebGL2. A shader may be refused (context loss, GPU
  refusal); `onError` must drop it and leave the fallback.

### 2.4 Motion, appearance, geometry and scroll

- `reduceMotion()` is reactive; `motion()` already turns durations to 0 when it
  is on. `colorScheme()` is reactive; `token()` follows it.
- `platform.version` is the OS version on iOS/macOS and the API level on
  Android; `platform.idiom` distinguishes `terminal`, `desktop`, `phone`, `pad`.
- `Scroll` exposes `onScroll` with `offset`, `contentSize` and `size`, plus
  `onScrollDragStart`/`onScrollDragEnd`/`onScrollEnd`. `onLayout` reports a
  view's bounds. Together they give a reliable overflow check and top/end
  state without guessing.
- `nsh/base` `Menu` owns placement, dismissal, focus and keyboard. Its popup
  accepts `popupStyle`, `popupStartingStyle`, `popupEndingStyle`; `ViewStyle`
  has `transformOrigin`, so a popup can scale from the trigger's edge.
- No 0.11.1 accessor reports reduced transparency, increased contrast, or glass
  availability. Do not invent one; use the OS version gate and document the
  boundary.

## 3. Feasibility tiers

| Tier | Where | What is real | What is not |
| --- | --- | --- | --- |
| **A. Native glass** | iOS 26+, macOS 26+ | The platform's Liquid Glass material, tinted from theme tokens. `interactive` adds press swell/highlight on iOS 26 and macOS 27. Real backdrop optics drawn by the OS. Android is never given a native tier in nsh 0.11.1: `glassEffect`/`backdropFilter` there allocates hundreds of MB of native heap on release builds (longbridge/nsh#8715), so `liquidTier()` returns `"fallback"` at every Android API level until nsh fixes it and the pin moves. | No custom refraction control; no chromatic aberration control; no luma-adaptive label tone exposed. |
| **B. Opt-in shader lens** | Web with WebGL2 (`webGlass: "shader"`), where the probe proves `sample_backdrop` works | WGSL `ShaderEffect`: edge refraction, specular rim, press uniforms. Canvas rim overlay as the always-present fallback. | Not allowed by default; no fake claim on Windows/Linux; performance and stale-backdrop risk; no platform material sampling guarantee. |
| **C. Solid Glass fallback** | Windows, Linux/GTK, Android at every API level in nsh 0.11.1 (longbridge/nsh#8715), older iOS/macOS, GPUI, TUI, web without opt-in | Existing `Button`, `DropdownMenu`, `control()`, `popover()`, `panel()`, `pane()`, solid materials and motion. | No refraction, no native glass; this is a deliberate, documented downgrade — not a look-alike. |

**Why Windows is Tier C even though it has shaders.** Issue #58 explicitly
requires automatic fallback to Solid Glass on Windows/unsupported backends.
Windows has `backdropFilter` and WGSL shaders, but not `glassEffect`; a custom
shader lens there would be a new, unproven visual language, not Apple Liquid
Glass. The design keeps Windows on Solid Glass and leaves a shader lens as a
possible later opt-in only if the Owner reopens it.

**Why GPUI is Tier C.** GPUI reports its host OS, so a version gate can look
like macOS/Windows while the backend draws neither backdrop nor `maskImage`.
Every liquid surface therefore accepts `glass: "off"` (the same escape hatch as
`nativeGlass={false}`), and a GPUI host passes it.

## 4. Proposed public API

### 4.1 Glass shell (issues #57 and #59)

Both public layouts gain the same additive contract. The default is the current
layout; `floatingCanvas` is opt-in so existing consumers keep working.

```ts
// src/sg/layout.tsx and src/sg/native-shell.tsx
export type FloatingPanels = {
  /** App-drawn bottom slot; mounted only on a wide desktop. */
  bottom?: JSX.Element;
  /** App-drawn right slot; mounted only on a wide desktop. */
  right?: JSX.Element;
  /** Bottom slot height in points (default 200). */
  bottomHeight?: number;
  /** Right slot width in points (default 300). */
  rightWidth?: number;
  /** Below this window width, no panels render (default 1100). */
  collapseBelow?: number;
};

floatingCanvas?: boolean;          // default false — classic shell unchanged
floatingPanels?: FloatingPanels;   // default undefined — no slots exist
```

Geometry and material names:

| Name | Value / role |
| --- | --- |
| `R.floating` | `18` — the floating content card's continuous radius (additive; `R.card` 14, `R.control` 11, `R.pill` 999 stay). |
| `FLOATING_INSET` | `12` pt desktop. |
| `FLOATING_COMPACT_INSET` | `8` pt when the shell is compact (below 760 pt or a compact size class) and on phones. |
| `FLOATING_PANEL_GAP` | `10` pt between the page and an inner bottom/right slot. |
| `floatingSurface()` | The one content surface: `token("card")` at high opacity, `backdropFilter: BLUR.pane`, `corners(R.floating)`, rim + inner hairline + edge + contact + a deeper ambient shade. |
| `floatingChrome()` | The one full-window chrome fallback layer: on the blur-capable fallback host (web — the only non-native blur-capable fallback; native Windows uses the system material) a `background` tint at ~78% and `BLUR.pane`; `floatingChrome(true)` (selected by the shell when `liveBlurBlocked()` — Linux/GTK, Android at every API level in nsh 0.11.1 — longbridge/nsh#8715 — a terminal — **or** when `explicitNativeGlass === false`, i.e. any `nativeGlass={false}` host: a GPUI embed or a Windows/macOS/iOS host opting out of native glass) paints the opaque `background` with no blur; native platforms use the system material instead. |
| `floatingPanel()` | An inner slot pane: `panel()` fill, `corners(concentric(R.floating, FLOATING_PANEL_GAP))`, a hairline separator. |

**Layout language**

- One full-window chrome layer (testID `sg-shell-chrome` / `native-chrome`)
  sits behind everything. On native glass it is the platform material
  (`macos` sidebar/window material with `behindWindow`, `windows` blur, `ios`
  backdrop material + a positive blur radius). On fallback backends it is
  `floatingChrome()`, which paints opaque `background` with no blur on a blur-less host. There is **no separate opaque top bar or left container**:
  `TitleBar`, rail/sidebar and nav strip are transparent over this layer.
- The content is one floating card (`sg-shell-canvas` / `native-canvas`) with
  `floatingSurface()`, inset by `FLOATING_INSET` from the chrome edges (top
  below the title bar, left after the rail/sidebar, right and bottom at the
  window edge), clipped with `overflow: "hidden"`, carrying the ambient light
  pools and the page scroll. The status dock/status bar stays, but inside the
  card's bottom edge with the existing ramp; it is not another opaque container.
- Optional panels are **inside** the floating card, not separate top/left
  containers: a right column and a bottom row, each an app-drawn slot with
  `floatingPanel()`, a 1 pt `border` hairline and a concentric radius. They are
  mounted only when the corresponding prop exists; `floatingPanels` itself is
  optional and absent by default.
- Panels render only on a desktop (`platform.desktop`) at or above
  `collapseBelow`; when the window narrows below it, both are unmounted and the
  page takes the space. There is no fake collapsed panel, no horizontal scroll,
  and no consumer content is remounted into a look-alike.
- On phones and narrow windows the floating card keeps an 8 pt inset, the phone
  bottom bar floats over it, and panels never render. Drawers float over the
  card; the card's content behind a drawer keeps its own surface.
- Classic (`floatingCanvas` absent or `false`) is structurally identical to the
  current layout and testIDs: root transparency rules, rail fills, title bar
  fills, dock, drawer, mobile bar and `nativeGlass` semantics are untouched.

### 4.2 Liquid controls (issue #58)

New module `src/sg/kit/liquid.tsx`, exported through the barrel.

```ts
export type LiquidMaterial = "regular" | "clear";
export type WebLiquidMode = "off" | "css" | "shader";
export type LiquidTier = "interactive" | "material" | "shader" | "css" | "fallback";

/** The truthful tier for this host; web needs an explicit webGlass mode. */
export function liquidTier(opts?: {
  os?: OS;
  version?: string;
  webGlass?: WebLiquidMode;
  shaders?: boolean;
}): LiquidTier;

export interface LiquidButtonProps {
  label?: string;
  children?: JSX.Element;
  icon?: IconName;
  iconRight?: IconName;
  size?: ControlSize;                 // sm 28 / md 34 / lg 40, as the kit
  tone?: "glass" | "primary" | "destructive"; // default "glass"
  material?: LiquidMaterial;          // default "regular"
  shape?: "capsule" | "rounded";      // default "capsule" (R.pill)
  tint?: string;                      // defaults from tone; glassTintColor
  interactive?: boolean;              // default true; platform press swell
  glass?: "auto" | "off";             // default "auto"; GPUI passes "off"
  webGlass?: WebLiquidMode;           // default "off"
  loading?: boolean;
  disabled?: boolean;
  selected?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  onPress?: () => void;
  style?: ViewStyle;
  testID?: string;
}

export interface LiquidMenuProps {
  trigger: JSX.Element;
  items?: MenuAction[];
  children?: JSX.Element;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: OverlayPlacement;       // top / bottom / left / right
  align?: OverlayAlign;               // start / center / end
  offset?: number;                    // default 12; the gap the popup grows across
  material?: LiquidMaterial;          // default "regular"
  expand?: boolean;                   // default true; scale/translate from trigger
  glass?: "auto" | "off";
  webGlass?: WebLiquidMode;           // default "off"
  popupStyle?: ViewStyle;
  testID?: string;
}
```

**Rendering rules**

- `liquidTier()` reads platform + version:
  - iOS ≥ 26 → `"interactive"`; macOS ≥ 27 → `"interactive"`; macOS 26 →
    `"material"`; Android at every API level in nsh 0.11.1 → `"fallback"`
    (no native tier: backdrop blur/`glassEffect` leaks native heap, longbridge/nsh#8715); otherwise `"fallback"`.
  - Web with `webGlass: "shader"` and `shadersAvailable()` → `"shader"`; with
    `webGlass: "css"` → `"css"`; otherwise `"fallback"`.
  - `glass: "off"` overrides any tier to `"fallback"`.
- **Tier A** draws `nsh/base` `Button`/`Menu` with a `liquidControl()` /
  `liquidPopover()` surface: `glassEffect` (`regular`/`clear`, with
  ` interactive` only on an interactive tier), `glassTintColor` from `tone`/
  `tint`/`token("glass-control")`, a `backdropFilter: BLUR.pane` fallback, a
  token fill, `corners(shape === "capsule" ? R.pill : R.control)`, the Solid
  Glass rim/hairline/contact shadow, and a focus ring. The native material owns
  the optics; no Canvas imitation is stacked on top.
- **Tier C** returns the existing `Button` (`variant` mapped from `tone`) or
  `DropdownMenu` with the same props. There is no shader and no glassEffect on
  Windows/Linux/Android/GPUI/TUI; the fallback is the existing, tested control.
- **Tier B (web opt-in)**:
  - `"css"`: `backdropFilter` + a Canvas-drawn specular rim/hairline; explicitly
    **no refraction** (honest "frosted rim" variant).
  - `"shader"`: `ShaderEffect` with `sample_backdrop`, edge refraction, a
    top specular rim and a `progress`/press uniform; a Canvas layer remains
    underneath as the fallback; `onError` drops the shader. Small controls and
    popups only; no full-window shader.
  - Both are off by default; `webGlass` is never consulted on a native tier.
- **Press:** on an interactive native tier the platform swells/highlights. On
  other tiers a small scale/opacity press uses
  `motion(MOTION.fast, MOTION.float, "transform, opacity")` and is skipped
  entirely under `reduceMotion()`; `motion()` already lands at once when
  reduced motion is on.
- **Menu expansion:** reuse `nsh/base` `Menu` for placement, dismissal, focus
  and keyboard. `expand` derives `transformOrigin` from `placement`/`align`
  (e.g. bottom placement → `top center`/`top start`/`top end`) and keeps
  `popupMotion()` with `POPUP_START`/`POPUP_EXIT`; the popup scales/translates
  from the trigger. There is no neck/morph; document that. Under reduced motion
  the transition is 0 and the menu lands without travel.
- **Contrast:** default `regular` is tinted and readable over arbitrary
  content. `clear` is intended for a controlled backdrop; it keeps the rim,
  hairline and focus ring, and it does not claim adaptive luma (nsh exposes no
  sampler). Do not use `clear` for long labels on unknown content.
- **Accessibility:** real `nsh/base` button/menu roles; `accessibilityLabel`
  required for icon-only buttons; loading reports busy; disabled is skipped;
  focus ring is an outline, never a replacement shadow. Decorative Canvas/
  Shader layers are `pointerEvents: "none"` and hidden from assistive
  technology. Keyboard and type-ahead come from the native menu, not a custom
  implementation.
- **Theme:** labels use `foreground`/`popover-foreground`; tint and rim use
  `glass-control`, `glass-rim`, `glass-inner`, `glass-edge`, `glass-shade`,
  `popover*`, `primary*`; light/dark follow `colorScheme()`. No new theme token
  and no literal hex.

### 4.3 Sidebar progressive blur (issue #59)

```ts
export type SidebarBlur = "auto" | "always" | "off";

// AppShellProps and NativeShellProps additions
sidebarBlur?: SidebarBlur;       // default "auto"
sidebarBlurHeight?: number;      // default 18 pt
sidebarBlurMode?: PBMode;        // default nativeMode(); GPUI passes "fallback"
```

- **Auto:** measure the sidebar viewport (`onLayout` on the scroll wrapper) and
  the nav content (`onLayout` on the inner content). When
  `contentHeight <= viewportHeight + 1`, no ramp is mounted at all. When it
  overflows, the bottom ramp shows until the end is reached, and the top ramp
  shows once the content has scrolled away from the top; both stay off at the
  corresponding end. `onScroll` (`offset`, `contentSize`, `size`) updates the
  state; a 1 pt hysteresis prevents flicker.
- **Always:** both ramps render whenever the sidebar has content, without
  requiring overflow or a scroll position. **Off:** no ramp and no measurement
  work.
- The ramps are the existing `ProgressiveBlur` stack: three layers by default
  (fewer than the dock's layers, because the sidebar is narrow), masked
  `backdropFilter` only, no app background fill. Layer k of N wears the MagicUI
  band mask (`transparent k/N, black (k+1)/N, black (k+2)/N, transparent (k+3)/N`;
  the last layer clips at the strong edge, `transparent (N-1)/N, black 100%`),
  blur `maxBlur / 2 ** (N-1-k)` — see `fix-sg-progressive-blur-ramps`.
  On iOS/macOS the masked blur draws the blur alone; the system sidebar material
  underneath is untouched. On web and Windows the same stack is CSS blur;
  Android draws no backdrop blur or mask material at any API level in nsh 0.11.1
  (longbridge/nsh#8715; `buildRows` forces fallback), and on Linux/GTK, Android,
  GPUI and TUI `sidebarBlurMode: "fallback"` (or
  `nativeMode()`) paints the opaque `fallbackRows` tint, using the sidebar's
  own fill colour so it matches the surface, and text stays readable. No fake
  blur is claimed there.
- **Scroll-driven reveal:** the stacks stay mounted while the nav overflows (or
  `always`) and slide along their edge by a pure 0..1 `rampProgress` (top:
  offset / height, bottom: remaining / height, clamped; fits/off → unmounted)
  with `translate` + `motion(MOTION.base, MOTION.ease, "transform, opacity")`;
  reduced motion snaps (motion() zeroes the duration). The stack keeps opacity
  1: measured in Chromium, an opacity below 1 on an ancestor of masked
  `backdrop-filter` layers turns the ancestor into a backdrop root and the blur
  stops sampling behind it, while a translate keeps the blur working.
- **Host-surface grounding (the white-haze fix):** a child `backdrop-filter`
  inside a parent that is both translucent and backdrop-filtered composites over
  the parent's group and pulls its pale fill (dark `panel` 4.3 % white) into
  every layer. The finish is fixed at the host surface itself (`src/sg/ground.tsx`:
  `groundedFill(fill, ground)` = opaque `token("background")` + one flat gradient
  layer per fill/ground layer; `groundedSurface` adds `blurStyle(blur)` through
  the blur gate; `PageGroundProvider`/`pageGround()` carry the floating card's
  `card` fill behind a page) — never with injected overlay base Views. Measured
  in Chromium on the shipped web package (old = sg-v2.9.11): float Preview rail
  dark top band 185→46 (top8), 127→39 (top20), body 39–54→40 (matches old
  39–40 over the card); classic UnifiedShell 181→31, 118→23, body 23; light
  floating top20 247→242, body 236–241→243–248, classic top20 247→241, body
  241–242; UnifiedShell sidebar dark stays 27, light 219–226. The floating
  canvas card fill reaches the page through `PageStack`'s `ground` prop (the
  provider wraps both the live `renderPage` page and the outgoing clone with a
  lazy function child); the classic content column grounds against
  `contentFillFor()`.
- **MagicUI gradient-blur reference:** `blurLevels = [0.5, 1, 2, 4, 8, 16,
  32, 64]`, `lastStart = 87.5`; layer k (0-based) `start = k * 12.5`, mask
  `linear-gradient(to position, transparent start%, black start+12.5%, black
  start+25%, transparent start+37.5%)`, last layer `linear-gradient(to
  position, transparent 87.5%, black 100%)`, blur `level`, zIndex index+1;
  `position` is `top`/`bottom`/`both`; our `buildRows` at N=8 / maxBlur 64
  matches these strings exactly (pinned by the count-8 test).
- **Reduced motion:** the ramp is a static image, so nothing needs to animate; a
  reveal snaps (motion() zeroes the duration) and the layers draw as before.
  There is no reduced-transparency accessor in 0.11.1, so do not invent one;
  the opaque fallback is selected by backend, not by a guessed preference.
- **Native material preserved:** on native glass the rail/sidebar keeps no app
  fill, and the ramp adds no tint; on fallback it overlays the token fill. A
  drawer uses the same rules with `withinWindow`.
- The pure decision helper is testable without a renderer:

```ts
export function sidebarRampFor(input: {
  mode: SidebarBlur;
  overflow: boolean;
  offsetY: number;
  contentHeight: number;
  viewportHeight: number;
}): { top: boolean; bottom: boolean };
```

`off` returns `{ top: false, bottom: false }`; `always` returns both true
whenever `contentHeight > 0`; `auto` applies the overflow and edge rules above.

#### 4.3.1 Native progressive blur / shader alternative (measured 2026-12-28)

There is no public macOS progressive-blur API. Two implementations exist, and
nsh 0.11.1 exposes neither:

- Core Image `CIMaskedVariableBlur` exists on macOS 27.2.1 (public, measured),
  and the private `CAFilter` named `variableBlur` (`inputMaskImage`,
  `inputRadius`, `inputNormalizeEdges`) exists too (measured on the macOS
  host). The public VariableBlur reference is an iOS/UIKit implementation
  (`UIVisualEffectView`), not a macOS API.
  `CALayer.backgroundFilters` do nothing in AppKit windows (nsh
  `docs/dev/pitfalls.md` lines 1348–1351), and the archived `macos-ci-backdrop`
  patches 0002/0003 measured the failures: a layer mask kills the backdrop
  capture, a child layer's backdrop is its parent's offscreen buffer, an
  own-layer filter blurs the window and takes the subtree's drawing with it,
  and transform-based scrolling stops the capture. That is why nsh kept the
  `NSVisualEffectView`/`PlainBlur` stack and why the public recipe is the
  layered masked `backdropFilter` (`docs/dev/styles.md` line 335).
- A `ShaderEffect` reads the content behind it with `sample_backdrop`. On
  macOS that picture is the window root's layer tree rendered with
  `renderInContext:` at the backing scale, capped at 4096 px a side
  (`crates/nsh-platform-macos/src/shader.rs`: `picture_size` 811–830,
  `backdrop_picture` 859–884, `Canvas::draw` 1244–1279; `MAX_SIDE` 4096 in
  `nsh-engine/src/shader_frame.rs`), so it can be a true high-resolution
  blur of in-window content. But:
  - the picture is the window's own layers only. A transparent window's
    desktop is not in it, and `renderInContext:` draws no video, web page,
    native backdrop blur or glass (`docs/dev/shaders.md` 260–261 macOS,
    275–276 iOS), so a
    `ShaderEffect` cannot replace behind-window vibrancy and would drop a
    native material behind the band;
  - a picture is retaken on the frame after the core or UI marks a change;
    layer-transform scrolling calls `shader::ui_changed` on every scroll step
    (`scroll.rs` `apply_offset` 1337–1339, function 1315–1340), and a frame
    shows one or two display frames after it renders (`shader.rs` header,
    `docs/dev/shaders.md`), so the blur can lag the content while scrolling;
  - picture textures have one mip level
    (`nsh-engine/src/shader.rs` 959–972) and the built-ins sample LOD 0
    (`nsh-core/src/shader.rs` 128–131), so there is no mip pyramid: a
    variable-radius Gaussian needs many taps, and a full-width band pays
    `renderInContext:` plus those taps on every scroll frame.

A shader tier is therefore plausible for small in-window ramps only, not as
a drop-in replacement for the mask stack; it needs a real-host quality and
frame-cost probe before it ships. The default stays the mask stack until nsh
fixes the backdrop sampling.

## 5. Tokens and materials: change vs derive

**No change to `theme/solid-glass.json`.** It is hash-pinned upstream; the new
surfaces are derived from existing tokens, so a consumer's brand override and
light/dark switch keep working.

| Existing | Status |
| --- | --- |
| `pane()`, `panel()`, `popover()`, `control()`, `field()`, `primary()`, `ink()`, `well()`, `knob()`, `selected()`, `hovered()`, `badge()`, `barSurface()` | Unchanged. Liquid controls fall back to these. |
| `R.card` 14, `R.control` 11, `R.pill` 999, `cornerCurve`, `corners()` | Unchanged; `R.floating` is added beside them. |
| `token("card")`, `background`, `panel`, `popover`, `popover-*`, `border`, `glass-*`, `primary*`, `foreground`, `muted-foreground`, `focus-line`, `brand` | Reused; no new token. |
| `MOTION`, `motion()`, `popupMotion()`, `POPUP_START`, `POPUP_EXIT`, `concentric()` | Reused; no new raw duration or curve. |

**New derived API**

- `R.floating = 18`.
- `FLOATING_INSET`, `FLOATING_COMPACT_INSET`, `FLOATING_PANEL_GAP`.
- `floatingSurface()`, `floatingChrome()`, `floatingPanel()`.
- `liquidControl(opts)`, `liquidPopover(opts)` (styles; `glassEffect`,
  `glassTintColor`, blur fallback, corners, shadows).
- `LiquidButton`, `LiquidMenu`, `LiquidMaterial`, `WebLiquidMode`, `LiquidTier`,
  `liquidTier()`.
- `SidebarBlur`, `sidebarRampFor()`; layout props `floatingCanvas`,
  `floatingPanels`, `sidebarBlur`, `sidebarBlurHeight`, `sidebarBlurMode`.

## 6. Platform and fallback matrix

| Platform | Floating shell | LiquidButton / LiquidMenu | Sidebar progressive blur |
| --- | --- | --- | --- |
| **macOS 26** | System material behind chrome; one high-opacity card. `glassEffect` = material (no press swell until macOS 27). | Tier A (`material`): native glass, app press scale for feedback. | Masked native blur; 3 layers; native material untouched. |
| **macOS 27+** (this host) | Same. | Tier A (`interactive`): native press swell/highlight and clipping. | Same. |
| **iOS 26+** | System material + card; safe areas; drawer over card. | Tier A (`interactive`). | Masked native blur; native material untouched. |
| **Android 8+** (blur-less in nsh 0.11.1, longbridge/nsh#8715) | No backdrop blur or glass material; opaque token chrome behind a readable opaque card. | Tier C: existing Solid Glass Button/DropdownMenu (`liquidTier()` returns `fallback` at every API level; no `glassEffect`). | Opaque `fallbackRows` tint (no blur; `buildRows` forces fallback). |
| **Windows 10/11** | `backdropFilter` + tint behind chrome (transparent window for system blur); circular corners. | Tier C: existing Solid Glass Button/DropdownMenu. No fake glass. | CSS `backdropFilter`; opaque tint if the window/backend cannot blur. |
| **Linux/GTK** | No backdrop; `floatingChrome()` opaque tint behind chrome; card stays readable. | Tier C: Solid Glass. | Opaque `fallbackRows` tint (no blur). |
| **Web (Chromium)** | CSS `backdrop-filter` behind chrome, card; floating is opt-in. | Tier C by default; `webGlass: "css"` (blur + Canvas rim, no refraction) or `"shader"` (WGSL `ShaderEffect` + Canvas fallback) opt-in. | CSS masked stack; fallback tint if the browser drops it. |
| **GPUI embed** | No backdrop/mask; opaque tint; pass `nativeGlass={false}`. | Tier C; pass `glass="off"`. | `sidebarBlurMode: "fallback"` opaque tint. |
| **TUI** | Flat token tint; no card glass, no radii; text-first. | Tier C / text; no Canvas icons. | Opaque tint or `sidebarBlur: "off"`. |

On every platform the content card remains readable in light and dark; no
platform is described as transparent when its backend has no transparency.

## 7. Performance and risks

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| `glassEffect` support cannot be queried | A version gate is a heuristic; the material may not draw for a host/OS build. | Gate on `platform.os`/`version`; always pair glass with a `backdropFilter` + token fill; `glass: "off"` for GPUI; screenshot evidence on macOS 27 and documented-only elsewhere. |
| Interactive glass clips content | Docs say `interactive` clips to the glass shape regardless of `overflow`; padding can be eaten. | Keep an internal padding budget; test labels/icons at every size; do not put focus rings outside the clip. |
| Clear glass contrast | No adaptive luma in nsh; clear glass over arbitrary content can lose text. | Default `regular`; `clear` only for controlled backdrops; keep a rim/hairline and focus ring; document the constraint. |
| No native menu morph | The reference's neck/morph is not available from `nsh/base` `Menu`. | Scale/translate from the trigger with `transformOrigin`; call it expansion, not a morph; no fake shader on Apple. |
| Web shader cost | `ShaderEffect` samples the backdrop per frame; WebGL2 context loss/refusal; stale refraction while scrolling. | Off by default; only small controls/popups; `shadersAvailable()` + `onError` fallback; pause when idle; test scroll/popup; ship `"css"` first, `"shader"` only after a measured probe. |
| Full-window chrome blur | A full-window `backdropFilter` is expensive on web and unnecessary where the card covers most of it. | Native platforms use the OS material; fallback uses a static tint + blur only in the opt-in floating mode; measure on web; document the cost. |
| Ten backdrop layers in the sidebar | Two ramps × several layers is a lot for a narrow area, especially Android. | Three layers, 18 pt height, mounted only on overflow, sliding by translate reveal (150 ms) with reduced motion snapping; `off` available for low-end hosts. |
| macOS backdrop sampling | nsh 0.11.1 leaves AppKit's `CABackdropLayer.scale` at 0.125 on a 2× display, so a masked blur is sampled below device resolution and upscaled (measured 2026-12-28; §2.2.1). Radius or layer tuning cannot fix it. | Document it; keep the radius/layer recipe; ask nsh to set the backdrop scale to the window backing scale; do not add a shader tier before a measured quality/cost probe. |
| Overflow measurement | Content can change after first layout; sub-pixel sizes can flicker. | `onLayout` viewport + content, `onScroll` sizes, 1 pt hysteresis; recompute when the nav item list changes; tests for short/long lists. |
| Version drift | `glassEffect` interactive semantics may change in a later nsh release. | Pin 0.11.1; `scripts/check-nsh-release.mjs`; re-test the tier helper and screenshots before moving. |
| Trademark/naming | "Liquid Glass" is Apple's term. | Descriptive use only, no Apple assets/affiliation, no claim of API parity. |

## 8. Test and screenshot evidence plan

**Headless tests (`nsh test`)**

- `liquidTier()`: iOS 26/25, macOS 26/27, Android API 33/32/35/unreadable all `fallback`
  (blur-less in nsh 0.11.1, longbridge/nsh#8715), Windows, Linux, web
  with `webGlass` off/css/shader and `shadersAvailable` true/false; `glass:
  "off"` always fallback.
- `LiquidButton`: supported tier renders `glassEffect` + `glassTintColor` and
  the right material/interactive string; Windows/Linux/Android render the Solid Glass
  `Button`; icon-only requires a label; loading/disabled; reduced motion skips
  the scale; `webGlass` is ignored on native tiers.
- `LiquidMenu`: supported tier uses `nsh/base` `Menu` with `popupStyle`,
  `transformOrigin`, starting/ending styles; fallback is `DropdownMenu`;
  `expand=false` keeps the popup at its resting origin; reduced motion lands at
  once; items still respond.
- Glass shell: classic default structure/testIDs unchanged; `floatingCanvas`
  renders the chrome layer and one card; `floatingPanels` absent by default;
  panels appear only at the wide desktop threshold; narrowing unmounts them;
  drawer/mobile keep the card and bottom bar; `nativeGlass={false}` still
  opaque.
- Sidebar: `sidebarRampFor` for auto/always/off, short/long content, top/end
  offsets, 1 pt hysteresis; layout mounts no ramps when short (or `off`), both
  while overflowing, sliding in and out with the pure 0..1 `rampProgress`
  (`translate` + `motion(MOTION.base, MOTION.ease, "transform, opacity")`, top
  0 at the top edge, bottom 1 at the top edge; reduced motion snaps); fallback
  mode paints the opaque tint; the in-app blur path grounds the host sidebar
  surface itself (`groundedSurface`), the native material paths keep the system
  material; no overlay base Views exist.
- Existing tests for `AppShell`/`NativeShell` continue to pass without changes
  to their default branches.

**Gates**

`nsh check`, `nsh test`, `nsh build`, `check-neutrality`, `check-corners`,
`check-icon`, `check-motion`, `check-i18n`, `check-kit-coverage` (new
`LiquidButton`/`LiquidMenu` in manifest + INTEGRATION + tests), `check-version`
(at release), `check-kit-contracts` (add liquid fallback/sidebar assertions if
the gate is extended), and `check-upstream-pin --local`.

**Visual evidence**

- macOS 27.2.1: Components Preview entries `LiquidButton` (regular/clear,
  sm/md/lg, default/pressed/disabled, light/dark), `LiquidMenu` (open, expanded
  from top/bottom, keyboard focus), `AppShell`/`NativeShell` variants `classic`
  and `floating` (with and without bottom/right panels), and the sidebar
  short/long/auto/off states at 1440×900 and a narrow width.
- Web Chromium: the same specimens, with `webGlass` off (Solid Glass fallback),
  `css` and, if the probe passes, `shader`; light/dark; 1440×900 and 420×850.
- Force-fallback captures use a demo-only switch planned in the implementation
  (`?glass=off`, `?floating=1`, `?sidebarBlur=off`; `NSH_SG_*` equivalents).
  These are harness switches, not public API.
- Windows 11 has since been measured on a real Windows 11 host (PR #132,
  `research/platform-matrix-0.10.md`); Linux/GTK, iOS, Android, GPUI and TUI
  stay documented-only on this host; no screenshot from this machine is
  labelled as their evidence.
- Keep captures under `.agents/reports/<date>-feat-glass-shell-liquid-glass/`
  and reference them from the change's final review, not from the public layer.

## 9. Recommended implementation slices

1. **Contracts and materials (no UI):** add `R.floating`, `FLOATING_*`,
   `floatingSurface/Chrome/Panel`, `liquidControl/liquidPopover`, the
   `liquidTier()` helper and `sidebarRampFor()`. Tests and types only.
2. **Sidebar blur (#59):** measure and mount the ramps in both layouts, with
   auto/always/off, fallback and reduced-motion paths. Smallest independent
   slice; proves the overflow plumbing.
3. **Floating canvas (#57), AppShell first:** chrome layer, one card, classic
   default unchanged, then the same for `NativeShell`; add panels and responsive
   thresholds last.
4. **LiquidButton (#58):** native tier + Solid Glass fallback; preview entry,
   tests, docs.
5. **LiquidMenu (#58):** native `Menu` popup surface with expansion origin +
   `DropdownMenu` fallback; keyboard/a11y tests.
6. **Web opt-in:** ship `webGlass: "css"` first; run a measured `ShaderEffect`
   `sample_backdrop` probe for `"shader"` and include it only if it is stable
   and performant. No Windows/Linux shader tier in this change.
7. **Docs, evidence, release:** update `INTEGRATION.md`, README, AGENTS, the
   Platform/Layout pages, preview catalog and locales; run all gates; capture
   macOS/web evidence; independent review; tag `sg-v1.5.0` after `sg-v1.4.0`.
   The version bump and tag happen only in the implementation release, not in
   this research change.

## 10. Open questions for the Owner

1. **Panels:** inside the one floating card (proposed) or as separate sibling
   glass cards? Inside keeps one shadow and one surface; separate reads more
   like independent canvases.
2. **Floating opt-in:** keep `floatingCanvas` opt-in (proposed) or make it the
   default for new consumers at `sg-v1.5.0`? The former protects every existing
   submodule.
3. **Chrome:** one full-window material (proposed) or a material only in the
   top/left margins? The latter is cheaper on web but can look like separate
   containers unless masked.
4. **Windows:** confirm no shader "liquid" tier, only Solid Glass, as issue #58
   states. A later opt-in could be a separate change.
5. **Web:** is `webGlass: "shader"` required for v1.5.0, or is the honest
   `"css"` rim variant enough until a measured probe passes?
6. **Menu naming:** `LiquidMenu` vs `LiquidDropdownMenu`; the reference uses
   dropdown/menu for different things. Proposed `LiquidMenu` for the public
   component, with `items` rows.
7. **Clear material:** allow it in the public API on day one, or default it off
   behind `material="regular"` until contrast is measured on real content?
8. **Version:** confirm `sg-v1.4.0` is the preceding release and `sg-v1.5.0` is
   the target; this research change does not bump either.

[#57]: https://github.com/jixoai/nsh-solid-glass/issues/57
[#58]: https://github.com/jixoai/nsh-solid-glass/issues/58
[#59]: https://github.com/jixoai/nsh-solid-glass/issues/59

## 11. nsh#9376 — the design guide's Liquid Glass rules applied (`feat-sg-liquid-glass-9376`, issue #206)

Source: `https://github.com/longbridge/nsh/pull/9376` ("docs: Teach the design guide
how to get Liquid Glass right", merged 2026-12-31, **docs-only** — no runtime API
change; the `glassEffect`/`glassTintColor` types in 0.11.1 are unchanged). Owner
2026-12-31: "我们的 AppShell 可能要大升级，这是官方提供的最佳实践，我希望你彻底践行。"

**What the guide now says** ("Cross-platform material strategy", "Where glass belongs:
chrome, floating panes, and content", "Tinting, curves, interactive pills, and overlays",
"Look at the glass, then hold it with a test"):

- **The colour is the tint.** iOS/macOS draw a view's `backgroundColor` *over* its glass
  material: `backgroundColor: "transparent"`, `borderWidth: 0`, colour in `glassTintColor`.
  Even a 30–50% fill turns a composer/menu/button into a flat grey slab.
- **Calibration table (light / dark):** menu, toast 0.34 white / 0.42 dark surface;
  composer or bar with muted text 0.32 (0.50 typing) / 0.58 (0.64 typing); quiet button
  0.56 / 0.08 white; coloured button with a label in that colour 0.20 / 0.26; coloured
  pill with a white label 0.78 / 0.72; main action pure black (dark: white) 0.88. Tint
  ≤ 0.8 normally, the main action ≤ 0.9 (at 0.80 white behind turns black into dark grey).
- **`regular` under text, not `clear`** (with Reduce Transparency on macOS draws `clear`
  as an opaque dark grey, in light mode too); `clear` stays for iOS pills over photos.
- **Own edge:** one 0.5 px hairline + one soft shadow (`0 6px 20px` at ~0.10 light,
  0.42 dark); in dark mode the light line is an `inset` (an outer light line refracts into
  bright smears). No opaque fill, solid border or heavy shadow on interactive glass.
- **Interactive glass:** `"regular interactive"` on the pressable view itself; a disabled
  control is plain `"regular"` (it must not swell under the finger).
- **No glass as large as the window or a pane** (measured ~55 vs ~115 fps scrolling on a
  120 Hz M3 MacBook with a window-size + pane-size glass on a nearly idle main thread).
  A window that must show the desktop takes ONE system material (`backdrop: "sidebar"` on
  macOS, `"popover"` Acrylic on Windows), nothing opaque over it, no glass pane on top.
- **Hold it in tests:** export the glass styles per material and assert liquid =
  transparent `backgroundColor` + tint ≤ 0.8 (main action 0.9), blur = `backdropFilter` +
  fill ≤ 0.8, a menu keeps its hairline and shadow, in both appearances.

**Applied in `src/sg/kit/liquid.tsx`** (SG is one neutral black-and-white light/dark
theme with no custom accent themes — Owner decision 2026-12-31 — so the guide's literal
white / black / dark-surface colours are allowed for the tints and edge; ink, fallbacks
and rings stay token-driven, no literal hex, no theme JSON change):

| Rule | Before (sg-v1.5.0) | Now |
| --- | --- | --- |
| Native fill | token fill over the glass (`surfaceStyle(tint, BLUR.pane)`) + `glassEffect`/`glassTintColor` | `backgroundColor: "transparent"`, `borderWidth: 0`, tint only in `glassTintColor` |
| Quiet button tint | `token("glass-control")` (55% light / 7% dark) | 0.56 white light / 0.08 white dark (`LIQUID_TINT_TABLE.quiet`) |
| Main action tint | `color-mix(primary 82%)` | pure black 0.88 light / white 0.88 dark (main-action cap 0.9) |
| Destructive tint | `color-mix(destructive 24%)` | 0.20 light / 0.26 dark (the coloured-button row) |
| Menu popup tint | `token("glass-control")` + `popover()` fill | 0.34 white light / 0.42 of `token("background")` dark (`liquidTintFor("menu", dark)`) |
| Native edge | Solid Glass rim/hairline/edge/contact/shade tokens | `liquidEdgeShadow(dark)`: `0 0 0 0.5px` hairline + `0 6px 20px` soft shadow; dark adds `inset 0 0 0 0.5px` light line |
| Disabled control | `"regular interactive"` (same as enabled) | plain `"regular"` (`liquidGlassEffect(..., disabled)`; `LiquidButton` passes `disabled`) |
| Interactive glass | `"regular interactive"` on a tier | on the pressable view (`BaseButton` own `style`), only while enabled |
| Web `css` tier | `surfaceStyle(token("glass-control"), BLUR.pane)` + Canvas rim | `backdropFilter` + ≤0.8 fill (`glass-control` 55%/7%, primary 78%, destructive 24%; popover 78% of `popover`) + the same edge + Canvas rim |
| Fallback tier | Solid Glass `Button`/`DropdownMenu` | unchanged (solid-glass recipe stays visually identical) |
| Selection | `token("glass-state")` fill | `token("glass-state")` in `glassTintColor` on native; fill on blur/fallback |

Exported additions (barrel re-exported): `liquidTintFor(surface, dark, typing?)`,
`liquidEdgeShadow(dark)`, `liquidButtonControl(opts)` (the pure `LiquidButton` surface seam:
forwards `tone`/`tint`/`material`/`shape`/`interactive`/`disabled`/`selected`/`dark` to
`liquidControl`), `LIQUID_TINT_TABLE`, `LIQUID_GLASS_TINT_MAX` (0.8),
`LIQUID_GLASS_TINT_MAIN_MAX` (0.9); `liquidGlassEffect` gains an optional `disabled`
flag, `liquidTint` an optional `dark` override, `liquidControl`/`liquidPopover` an optional
`dark` override for pure tests. `LiquidTintSurface` is `menu | composer | composerTyping
| quiet | tone | pill | main`. Note: `tone` and `pill` tint `token("destructive")` (SG's
only coloured tone); the guide's green Merge example is the coloured-button row.

**Helper semantics changed for external callers (P2-4):** `liquidTint(tone, tint?, dark?)`
previously returned the Solid Glass token tint (`token("glass-control")` /
`color-mix(primary 82%)` / `color-mix(destructive 24%)`); it now returns the calibrated
native `glassTintColor` (quiet `rgba(255, 255, 255, 0.56)` light / `0.08` dark for `glass`,
black/white 0.88 for `primary`, `token("destructive")` at 0.20/0.26 for `destructive`; the
optional third `dark` argument defaults to the live scheme). SG's fallback/blur token tints
moved to the private `liquidTintFallback(tone, tint)` / `liquidBlurTint(tone, tint)`, so
the library's own fallback look is unchanged; a consumer calling `liquidTint()` directly
for a Solid Glass fill should pass `tint` or use `token("glass-control")`. Recorded in the
INTEGRATION next-release note.

**Interactive buttons carry the guide's own edge (P2-5 reading):** the guide's "never
smother interactive Liquid Glass controls" rule bans an app-heavy shadow, a solid border,
an opaque fill or glass-on-glass — it does not ban the material's own hairline + soft
shadow. So every native surface (`liquidControl` and `liquidPopover`, enabled, disabled and
interactive alike) draws `liquidEdgeShadow(dark)`: the interactive glass still carries the
guide's own edge, and the "never smothered" wording refers to extra app chrome. The earlier
"never smothered by an app shadow, border or fill" comment was aligned with that reading.

**Deviations and limits**

- **Literal tints:** the guide's white / black / dark-surface rgba values are literal in
  `liquid.tsx` (Owner decision, see above); `token("background")` is still used for the
  dark-surface tint so dark follows the theme. Every other colour is a token.
- **`composer`/`pill` rows are table-only:** SG has no composer or coloured-pill Liquid
  Glass control in this module; the table exports them (`liquidTintFor("composer", dark,
  typing?)`, `liquidTintFor("pill", dark)`) for a consumer that builds such a surface, and
  `check-contrast.mjs` measures the composer row's muted ink.
- **Window material exception (recorded, Owner 2026-12-28 reference):** SG's AppShell
  floating canvas (`FloatingChromeLayer`), `NativeShell` and `SmallWindow` keep the macOS
  `backdrop: "sidebar"` `behindWindow` material (Windows `"popover"` Acrylic) as the
  guide's "window that must show the desktop" case. The guide's frame-rate cost (~55 vs
  ~115 fps on a 120 Hz M3 MacBook) is **unmeasured here**; no glass pane sits on top and
  the card is opaque (`floatingSurface()`).
- **Other glass surfaces audited, unchanged:** `glassEffect`/`glassTintColor` appear in
  `src/sg/kit/liquid.tsx` only (SmallWindow dropped its glass tier in `sg-v2.10.0`;
  `smallWindowMaterial().glassEffect` stays `undefined`, never revived). Overlays
  (`popover()`, `panel()`, `pane()`, dialogs/sheets/toasts) and the HUD (`hudSurface`) are
  Solid Glass / blur recipes for non-native hosts, not native `glassEffect` surfaces —
  their look is unchanged. The sheet's iOS 26 own glass wash (0.5 light / 0.6 dark, opaque
  at full height) from the guide's "Let an iOS sheet's own glass show" is **not** applied:
  SG's `Sheet` draws `popover()` over the native Dialog layer everywhere, not a
  `glassEffect` sheet, so there is no iOS 26 sheet glass to wash; recorded as a documented
  deviation for a future sheet-on-glass change.
- **No headless proof of the look:** a headless test does not draw the Glass material
  (`app.viewStyle` shows transparent `backgroundColor`, border widths, `boxShadow`, corner
  radii — the `glassEffect`/`glassTintColor` strings are proven by the recipe assertions in
  `liquid.test.tsx`, not by reading the app's style). The guide's "look at the glass over
  moving content, light and dark, with Reduce Transparency on" check on a real macOS 26/27
  host is still required and was not recaptured in this change.
- **Fallback tier is structurally pinned (P3(a)):** `liquid.test.tsx` checks the fallback
  recipe has no `glassEffect`/`glassTintColor`, keeps `token("glass-control")`,
  `BLUR.pane` and the Solid Glass inset-highlight + drop-shadow boxShadow, and live
  fallback tests (Windows/Linux/Android/web-off) render the unchanged Solid Glass
  `Button`/`DropdownMenu`; the contract gate pins that the fallback branch still goes
  through `surfaceStyle` + `liveBlurBlocked` (Android blur-less) and that
  `liquidTintFallback` exists. The fallback look is a structural assertion, not a pixel
  comparison (no screenshot recapture in this change).
- **No version bump:** current tree stays `sg-v2.13.2`; tests 1070 in 81 files,
  contract gate 950 self-checks (rule (ae) 32 probes + 27 self-test cases), contrast
  self-test 97.

**Tests added (nsh#9376):** `liquid.test.tsx` — calibration table + caps + `liquidTintFor`
values (menu/composer/typing/quiet/tone/pill/main), `liquidEdgeShadow` light/dark (inset
light line in dark), `liquidGlassEffect` disabled → plain `regular`, native `liquidControl`
transparent + `borderWidth: 0` + tint + edge + no `backdropFilter`, main action 0.88
black/white, web `css` ≤0.8 fill + blur + edge, fallback unchanged, native `liquidPopover`
transparent + menu tint + edge + never interactive, clear relief, live macOS 27 light and
dark fixture runs (transparent background, border widths, resolved 0.5/6/20 shadow layers,
"regular interactive"/"regular"/"regular" readout, menu opens); contract gate rule (ae)
pins the source recipe, table, caps, edge, disabled fallback and the docs notes (nsh#9376,
no glass as large as the window, the `backdrop: "sidebar"` exception, unmeasured cost);
`check-contrast.mjs` measures `Liquid quiet`, `Liquid menu`, `Liquid composer`
rest/typing, `Liquid primary` (0.88), `Liquid destructive` (0.20/0.26), the blur
`glass-control` fill and the selected glass state (54 Liquid rows over light/dark; 85 → 97
self-tests; the gate also cross-checks the source `LIQUID_TINT_TABLE` and ignores comment text
in the literal-hex scan).
