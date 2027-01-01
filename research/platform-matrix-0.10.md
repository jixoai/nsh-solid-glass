# Platform matrix — NSH 0.11.1

Scope: every platform NSH 0.11.1 supports, with the facts this demo relies on for material, corners,
window chrome/title bars, safe areas and gradient text. GPUI and TUI are embedding targets, not app
packages. Android is supported from Android 8+ (API 26+) and is **blur-less at every API level in nsh
0.11.1** (longbridge/nsh#8715: every view with `backdropFilter` or `glassEffect` allocates hundreds of MB of
native heap on release builds; Solid Glass paints opaque token surfaces there and re-enables blur only after
an nsh fix + pin bump).

## Sources and verification boundary

- **Runtime**: pinned `nsh 0.11.1` (`9b9260c`, the `v0.11.1` tag). The type stubs under `.nsh/types/nsh/` are the
  API authority; `nsh build` is the compile authority.
- **Docs**: the `longbridge/nsh` checkout at `v0.11.1` (`9b9260cd8ce04e797729e424c6188f79715bce85`,
  website/docs), because the released CLI ships no docs. Every API below was also checked in the installed
  0.11.1 stubs; a doc/API mismatch would be resolved by the stubs and `nsh build`.
- **New in 0.11.0**: `backgroundClip: "border-box" | "text"` (gradient text), `clipPath` and
  `fontVariationSettings` style keys, the `ShortcutInput` base component, and the gradient-text drawing
  work in the platform backends. The gradient-text truth below is from `styling.md` §Gradient text and the
  `v0.11.0` implementation; it is documented, not visually measured. The demo builds and passes `nsh check`/
  `nsh test .` on macOS; no web build or screenshot comparison of gradient text was captured for this pass.
- **Measured on real hosts**: macOS (AppKit host), Windows 11 (Win32 host, 2560×1600 @150% + packaged
  app) and web (WASM in Chromium). Linux/GTK, iOS, Android, GPUI and TUI are **documented only**: no host
  here can build or run them, so nothing in their rows is marked verified. Windows 10 (and Windows 11 21H2,
  builds below 22621) is documented-only: no system Mica / system backdrop.
- The demo's own pages describe the same matrix; keep them in sync with this file.
- **Liquid Glass on macOS 26+/iOS 26+ (nsh#9376, 2026-12-31, docs-only guide update):** the native
  `glassEffect` tiers in `src/sg/kit/liquid.tsx` follow the guide — `backgroundColor: "transparent"`,
  `borderWidth: 0`, colour in `glassTintColor` from the calibration table (≤ 0.8; main action 0.88),
  own 0.5 px hairline + `0 6px 20px` soft shadow (inset light line in dark), `"regular"` under text,
  `"regular interactive"` on the pressable view only while enabled (disabled plain `"regular"`).
  **Exception (Owner decision):** SG's AppShell floating canvas / NativeShell / SmallWindow keep the
  macOS `backdrop: "sidebar"` `behindWindow` material (Windows `"popover"` Acrylic) as the guide's
  "window that must show the desktop" case; the guide's ~55 vs ~115 fps scrolling cost on a 120 Hz
  M3 MacBook is **unmeasured here** — a full-window `glassEffect` or pane-sized glass is otherwise
  avoided. The guide's iOS 26 sheet wash (0.5 / 0.6) is not applied: SG's `Sheet` draws `popover()`
  over the native Dialog layer, not an iOS 26 `glassEffect` sheet. Details: `research/liquid-glass.md` §11.

## Matrix

| Platform | Backdrop blur / system material | Corners | Window chrome and title bar | Safe areas | Fallback | Verified |
| --- | --- | --- | --- | --- | --- | --- |
| **macOS 14+ (AppKit)** | A masked `backdropFilter` draws the blur alone at its exact radius (no material tint); AppKit still samples the backdrop at its `CABackdropLayer.scale`, which nsh 0.11.1 leaves at 0.125 on a 2× display (measured 2026-12-28 — low-resolution/upscaled blur; `liquid-glass.md` §2.2.1). `macos={{ backdrop: { material, blending, state } }}` places an `NSVisualEffectView` below a view (`titlebar`, `sidebar`, `popover`, `hudWindow`, `windowBackground`, …); `behindWindow` needs a transparent window. Liquid Glass on macOS 26+ via `glassEffect`. — `styling.md` §Filters and blending; `macos.md` §What differs on macOS; `types.d.ts` `MacOSBackdrop` | Native `borderCurve: "continuous"` (superellipse). — `styling.md` §Borders and corners | Hidden system title bar (`titleBar: { style: "hidden", height }` in `nsh.json` or a window); app draws the top row. `nsh/base` `TitleBar` handles drag, double-click and traffic-light/right-side padding; `nsh/desktop` `titleBar()` reports `{ height, left, right }`; `desktop={{ windowDrag, windowControl }}` for custom bars/buttons. Traffic lights sit at the left; full-screen changes the reserved area and `TitleBar` reflows. — `base.d.ts` `TitleBar`; `desktop.d.ts` `TitleBarOptions`/`TitleBarArea`; `rust.md` §Desktop title bars; `design-guides.md` §Choose a stable shell | `safeAreaInsets()` / `env(safe-area-inset-*)`; 0 for a normal desktop window; display `cutouts` reported by `nsh/desktop` for notched displays. — `device-and-environment.md` §Safe areas; `desktop.d.ts` `Display.cutouts` | Opaque window + Solid Glass surfaces when a transparent window is not wanted; the rail/title bar keep the app's own tint over the system material. | **Measured** (1440×900, light/dark, narrow 900×700) |
| **Windows 10 1809+ / 11 (Win32, Direct2D)** | CSS-shaped `backdropFilter` (every filter) with `maskImage` for progressive ramps. `windows={{ backdrop: { material: "blur" } }}` draws Windows 11's system blur of what is behind a *transparent* window; in an opaque window it draws nothing. A window-level material (`nsh.json.window` or `<Window>` `"backdrop": "window"`, `"transparent": false`, hidden title bar) uses Windows 11 Mica behind the whole client area; the demo's Windows window is this framed Mica window and `windowBackdrop="window"` on all three shells washes every navigation surface with `floatingWindowChrome()` and mounts no per-view blur (a consumer's transparent window keeps the per-view blur, or draws the shell's own `windowControl` captions). — `styling.md` §Filters and blending; `windows.md` §What differs on Windows; `types.d.ts` `WindowsBackdrop` | Circular corners of the same radius (`borderCurve: "continuous"` is not drawn). — `styling.md` §Borders and corners; `windows.md` §What differs on Windows | Hidden title bar; caption buttons (minimize/maximize/close) at the right. `titleBar()` reports `right` and `left` 0 (no macOS traffic-light room — the split `TitleBar` panes add the runtime inset themselves, so NativeShell bakes none; `feat-sg-native-topbar-brand`); `desktop={{ windowDrag, windowControl }}`; a `windowControl: "maximize"` view gets Windows 11 snap layouts. `controlsOffset` moves caption buttons in/down. — `desktop.d.ts` `TitleBarOptions`; `platform-specific.md`; `design-guides.md` §Choose a stable shell | `safeAreaInsets()` / `env()`; 0 on a normal window. — `device-and-environment.md` §Safe areas | Translucent app surfaces over the app's own background; CSS `backdropFilter` is the supported path, and the opaque tint from `progressive-blur.tsx` covers reduced-transparency settings. Windows 10 (and Windows 11 21H2, builds below 22621) is documented-only: no system Mica / system backdrop, so the 40% wash sits over the opaque window background. | **Measured (Windows 11)** (framed Mica WS_CAPTION + DWMWA_SYSTEMBACKDROP_TYPE 2, titleBar().right 138, native WM_NCHITTEST captions, 2560×1600 @150%, dark/light, packaged app) |
| **Linux GTK 4.14+** | **No `backdropFilter`** (the background color still draws). `maskImage` is drawn. Window `backdrop` also draws no system material. — `linux.md` §What differs on Linux; `styling.md` §Filters and blending | Native `borderCurve: "continuous"`. — `styling.md` §Borders and corners | Hidden title bar is an app-drawn row; GTK places window buttons by the desktop's decoration layout, so `controlsOffset` has no effect and `titleBar()` reports `right` for the current decoration. `desktop={{ windowDrag, windowControl }}`. — `desktop.d.ts` `TitleBarOptions`; `platform-specific.md` | `safeAreaInsets()` / `env()`; 0 on a normal window. — `device-and-environment.md` §Safe areas | **Opaque fallback required**: `progressive-blur.tsx` `mode: "fallback"`/`fallbackRows` paints a fading `backgroundImage` tint; Solid Glass surfaces stay readable. | Documented only |
| **iOS 15+ (UIKit)** | A masked `backdropFilter` draws the blur alone at its exact radius. `ios={{ backdropMaterial: "ultraThin" \| "thin" \| "regular" \| "thick" \| "chrome" }}` picks the system material and tint for that blur; Liquid Glass (`glassEffect`) on iOS 26+. — `styling.md` §Filters and blending; `types.d.ts` `BackdropMaterial` | Native `borderCurve: "continuous"`. — `styling.md` §Borders and corners | No system title bar in-app: the app draws its top row; `titleBar()` is 0 off the desktops, so use the app's own bar height + `safeAreaInsets().top`. `NavPage`'s system header is the platform header when a navigation stack is used. — `navigation.md` §Safe areas under the header; `device-and-environment.md` §Safe areas | Notch/status bar/home indicator via `safeAreaInsets()` or `env(safe-area-inset-*)`; `NshAppView` below your own header gets the insets that apply to it. — `ios.md` §Notes; `device-and-environment.md` §Safe areas | Solid Glass surfaces with no system material; `backdropMaterial` is the native fallback for the blur. | Documented only |
| **Android 8+ (blur-less in nsh 0.11.1)** | Android 8+ (API 26+) is supported, but **no `backdropFilter` or `glassEffect` is drawn in nsh 0.11.1**: on release builds every blurred view allocates hundreds of MB of native heap (~1 GB on a 20-surface page, killed by lowmemorykiller; blur off + opaque tokens ~36 MB; longbridge/nsh#8715, unfixed on nsh main `73a65255`). No system window material from the app. — `styling.md` §Filters and blending; `android.md` §Activity setup; issue #8715 | Native `borderCurve: "continuous"`. — `styling.md` §Borders and corners | No in-app system title bar: the app draws its top row; `titleBar()` is 0; add the status-bar inset yourself. System bars are edge-to-edge from API 35. — `android.md` §Activity setup; `device-and-environment.md` §Safe areas | `safeAreaInsets()`/`env(safe-area-inset-*)` cover system bars, cutout and keyboard; a host can add `setAdditionalSafeAreaInsets`. — `android.md` §Activity setup; `android.md` §`NshView` | Opaque Solid Glass surfaces at every API level (no blur, no glassEffect, no ramp blur); re-enable only after nsh fixes #8715 + pin bump. | Documented only |
| **Web (WASM in a browser)** | CSS `backdrop-filter` and `mask-image`: the same blur/ramp stack as the source CSS. No system window material. — `web.md`; `styling.md` §Filters and blending | `borderCurve: "continuous"` where the browser has CSS `corner-shape` (Chromium); elsewhere circular corners of the same radius. — `styling.md` §Borders and corners | No window chrome: `TitleBar`/`titleBar()` are inert and report 0, so the app bar uses its own height + `safeAreaInsets().top` (usually 0). The app surface is the container; `windowSize()` follows the container. — `web.md`; `desktop.d.ts` `titleBar()` | `env(safe-area-inset-*)` / `safeAreaInsets()` if the container has insets; 0 in a normal page. — `device-and-environment.md` §Safe areas | CSS blur stack; Solid Glass surfaces; opaque/translucent app background keeps text readable. | **Measured** (1440×900 light/dark, 900×800 and 420×850 narrow) |
| **GPUI embed** | **None**: `filter: blur()`, `backdropFilter` and `mixBlendMode` are not drawn (`gpui.md` §Limits). | `borderCurve: "continuous"` falls back to circular corners. — `gpui.md` §Limits | The hosting GPUI app owns the window, chrome and menus; NSH draws only the view. A plain TSX root opens in the host's implicit first window. — `gpui.md` | 0; the host view decides. — `tui.md`/`device-and-environment.md` §Safe areas | `progressive-blur.tsx` `mode="fallback"` opaque tint (GPUI also drops `maskImage`, so a masked ramp has a hard edge). | Documented only |
| **TUI (terminal)** | None: cells, no blur, no shadows, no radii. — `tui.md` | Not drawn; boxes use line characters. — `tui.md` | No window chrome; leave app-drawn title bars out for `platform.idiom === "terminal"`. — `tui.md` §Platform differences | Safe area and keyboard height are 0. — `tui.md` | Text labels, state in characters/attributes; the opaque `fallbackRows` tint still applies. | Documented only |

## Edge fade (`maskImage`, `feat-sg-edge-fade`)

The `edgeFade` opt-in (shells + public `PreviewPanel`) melts a scrolling list's edges into the background with a
vertical `maskImage` linear gradient (`edgeFadeMask`/`edgeFadeMaskFor` via `EdgeFade`), percentage-only stops
(no `calc()`/lengths; nsh's CSS gradient parser accepts `%` or lengths, so `%` is the portable form). nsh 0.11.1
draws `maskImage` on:

| Platform | `maskImage` on the nav viewport |
| --- | --- |
| macOS (AppKit) | Drawn: the view's layer gets a `CAGradientLayer` mask (`set_masks`), covering the view, its backdrop and its children. **Measured: headless only** (mask string + wrapper readout; no real-host screenshot). |
| iOS (UIKit) | Drawn: the view's layer gets a `CAGradientLayer` mask (`set_masks`). Documented only (no host run here). |
| Windows (Direct2D) | Drawn: `push_mask` with a gradient brush over the view's subtree (`render.rs`). Documented only. |
| Linux/GTK | Drawn: `push_mask` (`gsk::MaskMode::Alpha`) around the view's draw (`decor.rs`/`view.rs`). Documented only (headless linux run covers the mask string only). |
| Web | Drawn: encoded as CSS `mask-image` + `-webkit-mask-image` (`encode.rs`). Documented only. |
| Android | **Encoder includes the mask** (`encode.rs`); no Android host run here, so drawn-ness on a device is unmeasured. Blur-less (nsh 0.11.1) still carries the encoder path. |
| GPUI embed | **Dropped** (`gpui.md` §Limits: `maskImage` is not drawn), so the edge draws whole (a hard edge) — documented boundary; the mask is never faked with a blur or an overlay. |
| TUI (terminal) | Cells: no `maskImage`; the layout still measures and the wrapper carries the mask style, which the terminal ignores. |

Verified: headless wiring + mask string (macOS/Linux test runs) and the nsh 0.11.1 source paths above; no real-host
screenshot of the mask on a scroll viewport was captured.

`EdgeFade` testability boundary: nsh 0.11.1's `app.viewStyle` exposes no `maskImage`, so live tests read the wrapper's
`accessibilityValue.text` (the mask the wrapper computes from the measured scroll state); the `maskImage` style
application itself is unit-tested through the pure `edgeFadeViewStyle(mask, base)` helper and pinned by the static
contract gate rule (ac) + a source read. On web a role-less wrapper carrying `accessibilityValue` gets nsh's hidden
`-value` description node + `aria-describedby` (not focusable, not audible on its own; low impact). The measured
scroll offset resets only when `measuring()` turns false→true (the measured Scroll actually mounts/remounts:
`edgeFade` off↔on with blur off, or blur off→auto with `edgeFade` off); same-while-measuring toggles (blur
auto↔always↔off with `edgeFade` on, auto↔always with `edgeFade` off, blur off→auto with `edgeFade` on) keep the
mid-scroll offset/ramp/mask.

## Gradient text (`backgroundClip: "text"`, nsh 0.11.0)

Set `color: "transparent"`, `backgroundImage: "linear-gradient(…)"` and `backgroundClip: "text"` on the
`Text` itself (not on a container); the background — colour and gradient layers — is then drawn inside the
glyphs. A view may carry several gradient layers (comma-separated, as in CSS); the kit's `GradientText`
writes a single `linear-gradient` because its presets are one gradient, and Windows draws only the top
layer of any stack. Platform truth, from `styling.md` §Gradient text and the release implementation:

| Platform | What is drawn |
| --- | --- |
| **macOS / iOS (Apple)** | Every gradient layer is clipped to the glyph outline; iOS builds the clipped background from the CoreText glyph path. |
| **Windows (Direct2D)** | The glyphs are filled with the **top gradient layer only** (one brush per glyph run); lower layers do not show. |
| **Linux/GTK** | Every layer is clipped to the glyphs (the snapshot is clipped to the text's path). |
| **Android** | Every layer is clipped to the glyphs. |
| **Web** | CSS `background-clip: text` (`-webkit-` also emitted). |
| **GPUI** | No box behind the text; the glyphs take the **first visible stop's colour**. |
| **TUI** | Each character takes the gradient colour at its place. |

The kit's `GradientText` is static: nsh 0.11.1 has no `backgroundPosition` / `backgroundSize`, no custom
keyframes (only `spin`/`ping`/`pulse`/`bounce`) and `transitionProperty` does not animate
`backgroundImage`, so upstream's sweeping `.status-shimmer` cannot be expressed; `maskImage` masks the
whole view (glyphs included), not just the paint, so it is not a substitute. The gradient's stops are
theme tokens chosen to clear WCAG AA as text (the raw `brand`/`signal` tokens are below AA in light and
are mixed toward `foreground` with the shared `toneInk()` recipe).

## Window options used by this demo

`nsh.json` `"window"` (read by every desktop runner; unknown keys fail the build in 0.11):

```json
{
  "title": "NSH Solid Glass",
  "defaultSize": { "width": 1440, "height": 900 },
  "minSize": { "width": 760, "height": 560 },
  "titleBar": { "style": "hidden", "height": 44 },
  "resizable": true
}
```

- Keys and types: `project-structure.md` §nsh.json (`window` row); `nsh-core/src/desktop/window.rs`
  `MainWindowOptions::from_json` (attributes plus `defaultSize`, `defaultPosition`, `display`,
  `defaultMode`, `restoreBounds`).
- The app draws its top row with `nsh/base` `TitleBar`; on desktops the bar height comes from
  `titleBar().height` (`44`), on web/iOS/Android from `APP_BAR_HEIGHT + safeAreaInsets().top`.
- `transparent: true` is the nsh.json launch default (the macOS `behindWindow` sidebar material and the
  Windows transparent-window per-view blur). The demo overrides it per platform in `App.tsx` with its own
  `<Window id="main">` (needs `capabilities.windows: true`, plus `capabilities.application: true` and
  `application.quitMode: "lastWindowClosed"` so closing that explicit window quits the app on every platform):
  on a Windows desktop `transparent={false}` + `backdrop="window"` (framed hidden title bar = Windows 11 Mica
  behind the client area, nsh's native caption buttons, `titleBar().right` 138), and `transparent`/`backdrop`
  left undefined everywhere else so the nsh.json window applies unchanged. On the Windows Mica path the demo
  wrappers pass `windowBackdrop="window"` to all three shells: every navigation/chrome surface wears the 40%
  `floatingWindowChrome()` wash and mounts no per-view `windows={{ backdrop }}` blur. Windows builds below
  22621 (Windows 10 and Windows 11 21H2) have no system Mica, so the 40% wash sits over the opaque window
  background and stays readable. System
  material is applied per view (`macos=` / `windows=` / `ios=` host props) where the backend supports it;
  Linux/GPUI keep the opaque fallback.

## Fallback rules this repo encodes

- Windows/macOS/iOS/web: the native masked stack uses MagicUI band masks (4-stop plateau per layer,
  the last layer clipped at the strong edge) and a scroll-driven translate reveal (reduced motion snaps);
  on the in-app fill + blur path the host sidebar/rail/stage surface itself is grounded (`groundedFill`/
  `groundedSurface`: opaque `background` ground + the fill as flat gradient layers) with no overlay base
  Views; native materials keep their system material (see `research/liquid-glass.md` §4.3).
- Linux/GTK and GPUI: no backdrop blur, so `src/sg/progressive-blur.tsx` switches to a fading opaque
  `backgroundImage` (`fallbackRows`); surfaces keep Solid Glass's edge treatment.
- Windows/GPUI: circular corners; the radius is unchanged, so the shapes still line up.
- Android: **blur-less at every API level in nsh 0.11.1** (longbridge/nsh#8715:
  backdrop blur and `glassEffect` allocate hundreds of MB of native heap on
  release builds and lowmemorykiller kills the app). `src/sg/blur-gate.ts` is the
  single gate: `backdropBlurAvailable()` is false on Android, every material
  recipe (`pane`/`panel`/`popover`/`control`/`barSurface`/`field`/`primary`/
  `floatingSurface`/`floatingChrome`/`hudSurface`, AI bubbles/InputGroup, liquid
  controls, shells, SmallWindow) omits `backdropFilter`/`glassEffect` and
  composites an opaque token fill, `smallWindowTier` → `fallback`, liquid has no
  Android tier, and every ramp stack takes the one-layer opaque fallback. A
  non-native drawer/overlay floating over page content is always one opaque
  readable fill with no blur and no ramp stacks (the same rule as Mica's opaque
  drawer), so page text never ghosts through. Blur returns only after an nsh fix
  for #8715 and a pin bump.
- All platforms: colors only from `theme/solid-glass.json` via `token()`; no per-platform hex forks.
- SmallWindow material (Owner report 2026-12-28) follows the floating canvas: macOS
  `sidebar` behindWindow material on every version (no Liquid Glass `glassEffect`/tint,
  no app wash, no `state` field — active is the nsh default), Windows Acrylic per-view
  host blur (no wash), Mica 40% wash, iOS `regular` + `BLUR.pane` (no wash), web 78% wash
  + `BLUR.pane`, opaque fallback (Android at every API level is `fallback` — no `android`
  tier member, nsh#8715). Its root is one drag region (`desktop={{ windowDrag: windowDrag() }}`,
  reactive accessor) with the Windows caption wrapper excluded (`desktop={{ windowDrag: false }}`),
  and its frame finish is inset-only: the root fills its host window, so an outer shadow
  sits at the window bounds (nsh moves outside drawing to a child container; the host window
  owns its shadow) and masked outer drop shadows are re-composited/re-blurred per frame the
  window moves (`nsh` `visual.rs`), which made dragging lag. nsh 0.11.1 does not include the
  macOS late-press drag catch-up (#8527, unmerged branch only): a press that lands while the
  main thread is busy can still start the drag from the current pointer position.

- macOS masked-blur sampling (measured 2026-12-28): nsh 0.11.1 implements a
  masked `backdropFilter` as `PlainBlur`, an `NSVisualEffectView` whose private
  `CABackdropLayer` it edits for the `gaussianBlur` radius only. AppKit leaves
  that layer's `scale` at 0.125 on a 2× display, so the blur is sampled below
  device resolution and upscaled; radius, mask and layer-count changes cannot
  raise it, and sg cannot reach it through a `ViewStyle`. `macos={{ backdrop }}`
  uses the same AppKit backdrop; `glassEffect` is a different native material,
  not a progressive blur. The layer-tree numbers and the upstream fix path are
  in `liquid-glass.md` §2.2.1; the shader alternative and its limits are in
  §4.3.1.
