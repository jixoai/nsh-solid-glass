# Liquid Glass on NSH — the nsh#9376 best practices

Source of the rules: `longbridge/nsh#9376` ("Teach the design guide how to get Liquid Glass right",
merged 2026-12-31), the official Design Guides section "Liquid Glass and macOS-style interfaces"
(https://nsh.dev/docs/design-guides.md). The library's Liquid Glass controls (`LiquidButton`,
`LiquidMenu`) and the shell window materials follow these; a consumer app composing its own glass
surfaces should too. nsh's own Liquid Glass guide is in the `nsh` skill's Design Guides.

## Where glass belongs

Glass is for **small parts that float over content that moves**: a composer, a menu, a pill, a
toolbar's buttons, the selected tab. The page itself, its cards and its settings groups are plain
fills (`pane()`/`panel()`/`card`). **No glass as large as the window or a pane:** a window material
under a window-sized or pane-sized glass held scrolling at ~55 fps versus ~115 fps with plain fills
(120 Hz M3 MacBook, one app — upstream's measurement). Keep reading/editing surfaces opaque. Keep
glass to **one layer per region**: never stack `glassEffect` inside `glassEffect` (no glass sidebar
inside a glass window root, no glass tab inside a glass tab strip). Adjacent glass regions part with
a two-line bevel divider (1 px specular highlight next to 1 px dark hairline), not heavy borders.

## The rules (each one a common failure)

| Rule | Why |
| --- | --- |
| **The colour is the tint** — `backgroundColor: "transparent"`, `borderWidth: 0`, colour in `glassTintColor` | A `backgroundColor` is drawn *over* the glass; even a 30–50% fill turns a composer, menu or button into a flat grey slab |
| **Calibrate the tint by what lies on it, light and dark apart** | Below ~0.3 dark glass lets text behind compete with placeholder; above ~0.8 it is a flat fill again; over a white page light glass flattens from ~0.55 |
| **Use `"regular"` under text, not `"clear"`** | With Reduce Transparency on, macOS draws `"clear"` as an opaque dark grey, in light mode too; `"regular"` turns into a plain light/dark fill. `"clear"` only over a controlled backdrop (iOS pills over photos/video) |
| **Give a glass surface its own edge** — one 0.5 px hairline + one soft shadow (`0 6px 20px` at ~0.10 light / 0.42 dark); in dark the light line is an `inset` | The material shows no edge on a white page and a popup window on macOS has no shadow; an outer light line in dark refracts into bright smears inside the menu |
| **Interactive glass goes on the pressable view itself**: `"regular interactive"` while enabled, plain `"regular"` while disabled | On iOS/macOS interactive glass takes touches that land on it — glass on a child can keep a press from the view around it; a disabled control must not swell under the finger |
| **Never smother interactive glass** — no opaque `backgroundColor`, solid border or heavy `boxShadow` over it; at most a `glassTintColor` | They block the lensing, specular rim and pointer highlight; let the material draw its edge |
| **One curve** — `borderCurve: "continuous"` on cards/menus/dialogs/sheets, `borderCurve: "circular"` on capsules/pills | The material, tint fill, hairline and clipping mask must match; inner rows concentric (`outerRadius − padding`); add 1 pt horizontal padding when switching a tab/pill from bordered to borderless glass so labels do not shift |
| **Lighten hover/pressed/shadow on glass** — low-alpha foreground washes, scale highlights ~0.6× on Windows Acrylic; a single hairline shadow instead of multi-layer drop shadows | Solid opaque hover tokens look like flat patches pasted on; heavy shadows show through translucent glass as dark smudges |
| **Let an iOS sheet's own glass show** — a wash of the popover colour over it (~0.5 light, 0.6 dark), opaque at full height | From iOS 26 a sheet below full height is Liquid Glass; an opaque popup background hides it; muted small labels lose ~25% contrast on it |
| **Darken light panes with the theme, not black** | Mixing black into an inactive light pane turns warm/tinted themes muddy grey; keep the clean theme background and dim headers/content instead |
| **Windows 11:** Acrylic (`backdrop: "popover"`) for translucent windows, `"sidebar"` (Mica Alt) for secondary; popups/menus near-opaque (~0.96) | Popups/partial redraws over native canvases do not reliably blur and can leave stale-frame ghosts |
| **Open the window ready for material from frame one** | `transparent` (macOS) and `backdrop` (Windows) are fixed at open — open transparent and paint an opaque ground for an opaque/Classic mode instead of recreating the window |
| **Do not rely on `backdropFilter` alone to blur the desktop on macOS 14–15** | On macOS `backdropFilter` blurs within the window only; `glassEffect`/`glassTintColor` draw nothing before macOS 26; an explicit `backdrop` overrides `glassEffect`, so leave `macos.backdrop` `undefined` on macOS 26+ |
| **Keep Linux and blur-less Android opaque** | Never ship a bare 50% translucent background where no blur exists; legible text wins |

**Tint starting table (`glassTintColor` alpha):**

| On the glass | Light | Dark |
| --- | --- | --- |
| Menu, toast (short rows, large hit areas) | 0.34 of white | 0.42 of the dark surface colour |
| Composer or a bar with muted text | 0.32 of white (0.50 while typing) | 0.58 (0.64 while typing) |
| Quiet button | 0.56 of white | 0.08 of white |
| Coloured button with a label in that colour | 0.20 | 0.26 |
| Coloured pill with a white label | 0.78 | 0.72 |
| Main action, pure black (white in dark) | 0.88 | 0.88 |

**What a surface is, per platform** (the design guide's cross-platform table):

| Platform | Window chrome | Floating surfaces |
| --- | --- | --- |
| macOS 26+ | plain opaque fills; a window that must show the desktop uses `backdrop: "sidebar"` | `glassEffect: "regular"` (`"regular interactive"` on controls) + `glassTintColor`, transparent background, hairline + one soft shadow |
| macOS 14–15 | transparent window + explicit `behindWindow` backdrop under a denser wash | `backdropFilter: "blur(24px) saturate(1.4)"` + tinted wash |
| iOS 26+ | native `NavPage` chrome | `glassEffect: "regular"` + `glassTintColor`, transparent background, `borderWidth: 0` |
| iOS < 26 | native `NavPage` chrome | `backdropFilter` + light tint or near-opaque fill + 1 pt hairline |
| Windows 11 | Acrylic (`"popover"`) or Mica Alt (`"sidebar"`) | near-opaque popups (~0.96) |
| Linux, Android (nsh 0.11.1 blur-less) | opaque theme surface | opaque fill + crisp hairline + soft shadow |

## In this library

- **`LiquidButton`, `LiquidMenu`** (`src/sg/kit/liquid.tsx`): native `glassEffect` + `glassTintColor`
  on iOS 26+/macOS 26+ (interactive only while enabled), the Solid Glass controls unchanged on
  every other tier (Windows, Linux, Android at every API level in nsh 0.11.1, older OS versions, web
  without opt-in, `glass: "off"`). Tiers from `liquidTier()`: `interactive`, `material`, `css`
  (opt-in `webGlass: "css"` — blur + Canvas rim, no refraction), `shader` (reserved), `fallback`.
  Props: `tone` (`glass`/`primary`/`destructive`), `variant`, `material` (`regular`/`clear`), `shape`
  (`capsule` = `R.pill`, `rounded` = `R.control`), `tint`, `interactive`, `glass` (`auto`/`off`),
  `webGlass` (`off`/`css`/`shader`). `LiquidMenu` is `nsh/base` `Menu` on a native tier (native
  placement/dismissal/focus/keyboard; `expand` scales from the trigger edge via `liquidMenuOrigin()`;
  no neck/morph; on a fallback tier it returns `DropdownMenu` with the same rows and props).
  **The rules above are the target for these controls and for every glass surface the app draws** —
  transparent background with the colour in `glassTintColor`, tints from the calibration table
  (token-derived, no literal hex), one 0.5 px hairline + one soft shadow (light line inset in dark),
  `regular` under text (`clear` an explicit opt-in), `"regular interactive"` only while enabled, glass
  on the pressable view, and the single main-action exception (`LiquidButton tone="primary"`,
  ≈0.88). Recorded deviation in sg-v2.13.2: the native tiers still keep a token fill over the
  material (`liquid.tsx` `surfaceStyle`), which the guide says flattens it into a grey slab — the
  parallel `feat-sg-liquid-glass-9376` change (issue #206) adopts the transparent-background recipe
  and the guide's checkable assertions; until it lands, apply the rules above to your own glass
  styling and keep a test that exports the style per material. `research/liquid-glass.md` holds the
  study, tints, deviations and measurements.
- **The window-material exception (recorded).** The AppShell floating canvas, `NativeShell` and
  `SmallWindow` keep the macOS `backdrop: "sidebar"` `behindWindow` native material (the window must
  show the desktop), with nothing opaque over it and no glass pane on top — a deliberate exception to
  "no glass as large as the window", with the scrolling frame-rate cost unmeasured here. Windows uses
  Acrylic (`backdrop: "popover"`) by default or the optional Mica path (`windowBackdrop="window"`);
  iOS uses `backdropMaterial: "regular"` + `BLUR.pane`; web uses CSS blur + a 78% wash; everything
  else is the opaque fallback.
- **Sheets** (`Sheet`/`Drawer`) sit on the native `Dialog` layer; the library keeps the Solid Glass
  `popover()` surface on the pane. A consumer adding glass to a sheet body follows the iOS sheet
  wash rule above. Popups/dialogs/toasts/HUD use the Solid Glass faces (the opaque/token paths), not
  stacked native glass.
- **Look at the glass where it is drawn.** A headless test does not draw the material,
  `app.screenshot` in the iOS simulator leaves out its blur, and a locked Mac draws it plain grey.
  Hold the rules in tests instead: export the glass styles per material and check that `liquid` has
  `backgroundColor: "transparent"` with a tint ≤ 0.8 (main action ≤ 0.9), that `blur` has a
  `backdropFilter` and a fill ≤ 0.8, and that a menu keeps its hairline and shadow in both
  appearances. The library's contract gate (`scripts/check-kit-contracts.mjs`) pins these.
- **Recorded limits:** nsh 0.11.1 exposes no glass-availability, reduce-transparency or adaptive-luma
  accessor; the truthful gate is `platform.os` + `platform.version` plus the `glass: "off"` /
  `nativeGlass={false}` escape hatch for embedding hosts. iOS 26/macOS 26+ virtualised hosts and
  `clear` under Reduce Transparency stay documented-only. `research/liquid-glass.md` is the full
  study, deviations and measurements.
