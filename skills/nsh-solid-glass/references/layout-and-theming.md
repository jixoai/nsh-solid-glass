# Layout, theme, materials, corners, motion and copy

The design system's sources of truth, in consumption order. The normative text is
`INTEGRATION.md` §1–§3; this page is the working summary.

## Theme tokens

`theme/solid-glass.json` carries the shadcn light/dark `cssVars` plus the Solid Glass `glass-*`
material tokens and `brand`/`brand-foreground`/`brand-muted`/`link`/`status-*` (and the derived HUD
tokens `signal`, `signal-soft`, `signal-line`, `hud-fill`, `hud-edge`). Point `nsh.json` `"theme"`
at the submodule's file and override tokens **in the app's own theme file** for brand colours; never
hard-code hex, `rgb()`/`hsl()` or palette classes in pages:

```ts
const color = token("foreground");
```

`token()` accepts the colour/number/font-family tokens; `primary-solid`/`mark-solid` and
`glass-blur*` are kept for upstream parity only. `token()` is imported from `"nsh"` (the library
only re-exports materials).

## Materials (`src/sg/materials.ts`, from the barrel)

| Export | What it is |
| --- | --- |
| `R` | Radii: `card` 14, `control` 11, `pill` 999, `floating` 18 |
| `BLUR` | `pane` `blur(26px) saturate(180%)`, `control` `blur(14px)`; `HUD_BLUR` 30 pt |
| `cornerCurve`, `corners(r)` | `{ borderRadius: r, borderCurve: "continuous" }` spreadable |
| `pane()`, `panel()`, `popover()`, `control()`, `barSurface()`, `field()`, `primary()`, `primaryDown()`, `ink()`, `well()`, `knob()`, `selected()`, `hovered()`, `pressed()`, `badge()`, `text()` | Surface/state/text recipes built from tokens |
| `floatingSurface()`, `floatingChrome()`, `floatingWindowChrome()`, `floatingPanel()` | The floating-canvas chrome and its inner slot pane |
| `hudSurface()`, `hudBackdrop()`, `HUD_SHADOW_MARGIN`/`EXTENT`/`LAYERS`, `shadowLayerReach()`, `hudShadowExtent()` | HUD face and its window backdrop/margin |
| `toneToken(tone)`, `toneInk(tone)`, `SemanticTone` | Accessible semantic tone ink |

Recipes read `colorScheme()`/`token()` inside render, so they follow a light/dark switch. The
four Solid Glass rules: **finish at the edge** (rim, inner hairline, outer edge, contact, shade —
never a gradient across a face), **heavy not airy**, **depth is thickness** (panel < card <
popover), **one state** (hovered, selected and held-open share the same clear pane).

Blur-less hosts are handled centrally by the internal blur gate (`src/sg/blur-gate.ts`): every
material helper already returns the opaque token fill with no `backdropFilter` on Linux/GTK,
Android (every API level in nsh 0.11.1, `longbridge/nsh#8715`) and terminals, so **do not add your
own `backdropFilter`** on a blur-less host — the shells, materials and `ProgressiveBlur` apply the
gate for you (the gate is not a barrel export; consumers never import it). The shell sidebar blur
ramps (`ProgressiveBlur`: MagicUI four-stop band masks, scroll-driven translate reveal) are wired
into the shells and `PreviewPanel`. A custom pane that hosts a `ProgressiveBlur` stack must ground
itself on the pane's own style — `{ backgroundColor: token("background"), backgroundImage:
layers.map((layer) => `linear-gradient(${layer}, ${layer})`).join(", "), backdropFilter: BLUR.pane }`
(the inline host-grounding recipe in `INTEGRATION.md` §6's `sg-v2.10.0` `rampBaseStyle` migration
note; the `groundedFill`/`groundedSurface` helpers are internal to `src/sg/ground.tsx`, not barrel
exports) — or the blur pulls a pale haze from a translucent parent. In practice, use the shells or
`PreviewPanel`, which already ground their surfaces.

## Continuous corners

```ts
import { corners, concentric, R } from "./ui/solid-glass";

// own style object, own curve
const cardStyle = { ...corners(R.card), padding: 16, backgroundColor: token("card") };
// nested: inner = outer - inset (never inline subtraction inside corners)
const innerStyle = { ...corners(concentric(R.card, 6)) };
```

- Every style object with `borderRadius` or a per-corner radius uses `...corners(r)` (or pairs the
  radius with `borderCurve: cornerCurve` in the same object). Do not repeat `borderCurve` beside
  `...corners()`.
- Every class-ish string (`class`, `className`, `*Class` props/variables, templates, conditionals)
  carrying a `rounded` utility also carries `corner-squircle`.
- Put the curve in the component's own style — never inherit it from a parent. Radius values stay
  as they are; pills stay pills (`R.pill`). Nested radii are concentric: `concentric(outer, inset)`.
  Rounded parts (indicator/thumb/caret/range) derive from their track or stay pills.
- Windows and GPUI draw circular corners of the same radius; web draws continuous only where
  `radius × 1.528 <= min(width, height) / 2` (pills fall back to circular — do not claim every web
  view is visibly superelliptical).

## Motion vocabulary (`src/sg/motion.ts`)

`MOTION`: `fast` 120, `base` 150, `medium` 200, `slow` 240, `flow` 300, `page` 240 ms (plus
`hud` 220, `hudMorph` 280, `hudPanel` 260, `breath` 4800); easings `ease`, `easeInOut`, `move`,
`float`, `spring`. Build transitions with `motion(MOTION.base, MOTION.ease, "backgroundColor, boxShadow")`,
`popupMotion()` (200 ms fade/zoom/slide for popup surfaces, paired with `POPUP_START`/`POPUP_END`/
`POPUP_EXIT`) or `blurReveal()`. No raw `transitionDuration`/`transitionTimingFunction`/
`transitionProperty` literals in app code; reduced motion is honoured by these helpers
(`motion()` snaps). Page switches: give the shell `renderPage={(id) => …}` — `PageStack` pairs
leaving/entering views with `sharedBounds`/`sharedTransition` and a 14 pt/14 px/280 ms blur, alternating
direction; reduced motion skips the clone. For a custom page stack, use `pageMotion(direction, phase)`,
`nextDirection()` and `cloneTop(scrollY)`.

## Bilingual by default (en + zh-CN)

Every user-visible string, accessibility label, placeholder, sample-data label and `labels` field
goes through `t()` from `nsh/i18n`; copy lives only in `locales/<name>.en.yml` and
`locales/<name>.zh-CN.yml` with identical key trees and `%{name}` placeholders:

- Kit components are prop-driven with English defaults: `ShellLabels` (one shared set: collapse/
  expand, menus, light/dark, more, all pages, close, `minimizeWindow`/`maximizeWindow`/
  `restoreWindow`/`closeWindow`), `AIChatLabels`, `DecisionCardLabels`, `ChartStatCardLabels`,
  `PreviewPanelLabels`, `SearchFieldLabels`, `PasswordInputLabels`, `CalendarLabels`, and the HUD
  labels. Pass every field through `t(...)` in the app so a language switch relabels in place.
- Shells carry no locale files. `LanguageSwitcher` (from the barrel) is self-contained and calls
  `setLocale`; pass it as `languageControl={<LanguageSwitcher />}`. `applyLocalePreference` /
  `localePreference` implement follow-system / English / zh-CN.
- No bare visible copy in pages; sentence case, no marketing fog; CJK + English is fine.

## Brand and language

With no `brand.logo`/`brand.glyph`, all three shells render `GlassMark` (an inline
`data:image/svg+xml;base64` image; the public layer imports no file assets). Pass your own
`brand={{ name, subtitle?, glyph?, logo? }}` and `brandMode: "none" | "logo" | "full"` (default
`"full"`). `brand.version` shows the Solid Glass release chip in the demo; a consumer passes its own
header meta instead. `edgeFade` (default `false`) fades the scrolling nav edge into the background.

## Width, safe areas and back

- The shells handle title-bar room (`titleBar().left` traffic lights, `titleBar().right` Windows
  captions; shell-drawn `windowControl` buttons on a frameless Windows window with a 138 pt reserve),
  safe areas (top off-desktop, sides/bottom on phones), narrow layouts (AppShell/NativeShell rail
  → drawer/compact, UnifiedShell overlay sidebar below 760 pt / compact) and the phone bottom bar
  (NativeShell, `mobileNav` rows) themselves. Do not set `titleBar.controlsOffset` with a shell.
- `onBack?: () => boolean` on all three shells is **app-level** back routing for flat in-shell
  routing: the shell registers one `nsh/mobile` `BackHandler` listener only while its overlay is
  open or `onBack` is provided; the overlay closes first, then `props.onBack?.() === true` handles
  it; `false`/omitted falls through to nsh's default (top `NavStack` pop, else app exit). Page-level
  interception belongs to `NavPage` (`popOnBack`, `onBackPress`, `onDismiss`, `popOnSwipe`).
  Do not return `false` from a bare `BackHandler` listener to "fall through" on nsh 0.12 (`longbridge/nsh#9242`
  regression; pinned 0.11.1 is fine) — let the shells own the listener.
- `onItemIntent?(id)` on shells and `onEntryIntent?(entryId)` on `PreviewPanel` are report-only
  preload hooks (hover + keyboard focus); use them to start a lazy `import()` before navigation.

## Platform truth (measured vs documented)

macOS, Windows 11 and web are the measured hosts; Linux/GTK, iOS and Android remain documented-only
unless you measured them. Blur: native material on macOS/iOS; CSS on web and transparent Windows;
**none** on Linux/GTK, Android at every API level in nsh 0.11.1 (`longbridge/nsh#8715`), GPUI, TUI
(use the opaque fallback those paths select automatically, or pass `nativeGlass={false}` /
`glass: "off"` / `mode: "fallback"` / `sidebarBlurMode="fallback"` for a GPUI embed). The per-platform
table lives in `research/platform-matrix-0.10.md` and `INTEGRATION.md` §5.
