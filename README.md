# nsh-solid-glass

A live research demo: **Solid Glass** (a shadcn/ui theme) ported to **NSH** (`longbridge/nsh`), a native UI framework rendered by AppKit / Win32 / GTK / UIKit / Android views — no webview.

The question: can the material survive outside a browser engine, and what does it cost to rebuild a desktop app on NSH?

## Open it

- **Live demo** — <http://nsh-solid-glass.jixoai.com/> (HTTPS works where GitHub has issued the custom-domain certificate).
- **Downloads** — [latest release](https://github.com/jixoai/nsh-solid-glass/releases/latest): the macOS app (zipped, ad-hoc signed — see [Run](#run)) and the web static site (zipped at its root).

Or run it locally (see [Run](#run)).

22 pages — **Components Preview is the home page** — including the live Component Kit, **AI Elements**, **Effects**, **Motion** (split out under Primitives), and four Showcase screens; 88 `nsh/base` reference entries, 85 `nsh/base` component exports, 244 public kit/AI/effects components, one theme — bilingual (English / 简体中文).

## Verdict

**Yes, the material ports.** The load-bearing ingredients all exist in NSH's native style model:

| Solid Glass needs | NSH has |
| --- | --- |
| shadcn `cssVars` tokens, `oklch()`, alpha, `color-mix()` | Read directly from a shadcn theme JSON; parsed natively |
| `backdrop-filter: blur(26px) saturate(180%)` | `backdropFilter`, real CSS on web/Windows; on iOS/macOS a *masked* stack draws the blur alone at its exact radius (no system-material tint); Android 12+ uses a system material and approximates the radius |
| Five-layer `box-shadow` with inset rims | Multi-layer `boxShadow`, including `inset` and negative spread |
| Gradients, masks, filters, transforms, transitions | All present (`backgroundImage`, `maskImage`, `filter`, `transform`, `transition*`) |
| iOS-style continuous corners | `borderCurve: "continuous"` on iOS, Android, macOS, Linux and Chromium web; Windows and GPUI draw circular corners of the same radius |
| Component-specific selectors | **Must be rewritten** as a component layer: `nsh/base` is headless |

The cost is not the theme. A 4,600-line demo page tree needs roughly 120 lines of material helpers; the rest is headless part styling and real product UI. It is:

1. **A headless component layer.** Every control's track, thumb, indicator, cell and menu surface is app-owned. The demo's `src/sg/` is that layer.
2. **Platform fallbacks.** Linux/GTK and GPUI draw no backdrop blur; the progressive ramp has an explicit opaque tint there (a GPUI host passes it). Android's system material approximates the blur radius.
3. **Electron shell APIs** (tray, auto-launch, updater, deep links, IPC) are a separate feasibility track, not covered by this style demo.

## What is in here

- `theme/solid-glass.json` — the upstream theme's light/dark `cssVars`, including the custom `glass-*` tokens.
- `src/sg/index.ts` — the single public entry: the complete Solid Glass component kit, materials, motion helpers,
  `Icon`, progressive blur, window helpers, page transition and the three layouts (`AppShell`, `NativeShell`,
  `UnifiedShell`). It is the only import a consumer needs.
- `src/sg/materials.ts` — the material recipe as native style functions: panel, card, popover, control, field, primary, ink, well, knob, selected, hover, badge, and `corners(radius)` — the one rounded-corner helper.
- `src/sg/motion.ts` — the shared `MOTION` timings/curves, `motion()`, `concentric(outer, inset)`, `popupMotion()`, popup start/exit presets and `blurReveal()`.
- `src/sg/controls.tsx` — normalized Solid Glass controls (Switch, Checkbox, Radio/Group, Field, NumberInput, OtpInput, Progress, Slider) built from `nsh/base`'s headless parts.
- `src/sg/kit/**` — the styled kit: `Button`/`IconButton`/`Link`/`ToggleGroup`, `Badge`, `Card` family, `Input`/`Textarea`/`Label`/`FormField`/`Select`/`Combobox`, `Avatar`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Tabs`/`Segmented`, `Accordion`/`Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `Resizable`, `Calendar`/`DatePicker`/`TimeField`, the color picker family, `EmojiPicker`, the `Carousel` family, `DataTable`/`Tree`/`Scrollbar`, `Toolbar`/`MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`/`Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`, `LiquidButton`/`LiquidMenu` (native `glassEffect` on iOS 26+/macOS 26+/Android 13+, the Solid Glass controls on Windows/Linux/older versions/GPUI/TUI, and an explicit `webGlass` opt-in), the SmoothUI-inspired `NumberFlow`, `BlurReveal`, `FluidHighlight` and `MorphSwitch`, the **AI Elements** base + patterns in `ai.tsx` (`Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`), and the ReactBits-inspired effects in `effects.tsx` (`Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard`).
- Other `src/sg` modules — `ui.tsx` primitives (Pane, Panel, Btn, Chip, Field, Demo, Row, …), `brand.tsx` `GlassMark` (the icon SVG rendered through `Image`), `language.tsx` `LanguageSwitcher`, `page-transition.tsx` `PageStack`, `layout.tsx` `AppShell`, `native-shell.tsx` `NativeShell`, `unified-shell.tsx` `UnifiedShell`.
- `assets/icon.png` / `assets/icon-macos.png` — the app icon: macOS 824/1024 inset and full-bleed variants, wired through `nsh.json` `icon`; vector sources beside them. `GlassMark` renders an inline `data:image/svg+xml;base64` URI generated from `assets/icon.svg` into `src/sg/assets/icon.ts` (`node scripts/gen-icon-data.mjs`); `scripts/check-icon.mjs` decodes it byte-for-byte against the SVG and rejects any `.svg`/`.png` import in `src/sg/**`, so an out-of-app-root submodule builds without the “is outside the app's directory” asset error.
- `locales/` — every visible string in English and Simplified Chinese (`nsh/i18n`), switched at runtime from either shell.
- `INTEGRATION.md` — the consumption contract: submodule + thin barrel, which layout to use, theme wiring and brand overrides, component inventory, platform/TUI matrix, pins, gates and migration slices.
- `src/shell/` — the demo wrappers: `AppShell.tsx` feeds the gallery registry to the glass layout, `NativeShellDemo.tsx` shows the native layout for evidence, `UnifiedShellDemo.tsx` shows the unified-toolbar layout.
- `src/pages/` — **Components Preview** (`preview`, the default home: 113 catalog entries covering 244 public components with variants, states, search, en/zh-CN and light/dark), the **AI Elements** page (`ai`: scripted assistant turn with reasoning, tools, plans, sources, confirmation, prompt composer, files, tests, terminal, stack trace and checkpoint), the **Effects** page (`effects`: six live cross-platform effects), the Component Kit, the `nsh/base` reference gallery, four Showcase screens, and a **Progressive Blur** page.
- `research/archive/` — the obsolete fork patches and corner-shape probe, kept for reference; `research/README.md` maps each to the nsh 0.10 feature that supersedes it. No fork patch is required.
- `openspec/` — proposal, design, tasks and spec for this demo.

## Public layer / integration

The public layer is `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` is its
single entry. `src/sg/kit/**` is a complete styled component library so consumer apps do not maintain generic
controls; only business-semantic composites stay in consumer repos. `src/pages/**`, `src/shell/**`,
`src/preview/**` and `App.tsx` are the demo gallery — live specimens, not part of the public layer.

It offers three layouts with one nav contract. **`AppShell`** (Glass Shell / Floating Canvas) is the glass
gallery/dev-tool shell: a full-width `TitleBar`, a rail that collapses to icons or a drawer, a status dock with a
progressive ramp, and an opt-in floating canvas card. **`NativeShell`** (Native Vibrancy) is the macOS/Windows
native-app shell: one unified vibrancy chrome with the traffic lights in the sidebar band, a grouped 192 pt
sidebar with counts, a collapsing sidebar, full-pill toolbar action clusters, a horizontal nav strip on Windows,
a compact toolbar with an ellipsis overflow on narrow desktops, and a phone bottom bar with a More sheet.
**`UnifiedShell`** (Unified Toolbar) follows the macOS unified titlebar/toolbar + navigation split-view pattern:
no top bar, a full-height sidebar (expanded or fully unmounted — never an icon rail) beside the main content, and
native window controls floating on the topmost layer. On macOS the traffic lights and sidebar toggle sit over the
sidebar while it is expanded and move over the main content when it is collapsed; on Windows the caption controls
always sit at the top-right of the main content region. The naming and fallback matrix are in `INTEGRATION.md`. In both layouts the left sidebar/rail (and its title band and drawer) is the
platform's own material on macOS/Windows/iOS, with no app fill or blur over it; the token tint and blur are the
fallback on web/Linux/Android and in a terminal (a GPUI embed reports its host OS — the same OS-based boundary as
`nativeMode()`). `INTEGRATION.md` has the API and the scenario for each.

In both layouts the nav `Scroll` starts at the sidebar's top edge and the brand/search header overlays it (scroll content uses top padding so the first row clears the header), with the top edge ramp covering the header area so scrolled rows soften instead of showing through the logo — matching Apple liquid-glass scroll-edge practice; `sidebarBlur="auto"` (the default) mounts a
three-layer masked ramp only while the nav overflows — bottom at the top, both mid-scroll, top at the end —
with 1 pt hysteresis; `"always"` keeps both on and `"off"` removes the ramps and their measurement. The ramps add
no app fill over the native sidebar material, use `sidebarBlurHeight` (bottom ramp 18 pt, clamped 8–48; top ramp is at least the overlaid header height) and
`sidebarBlurMode`, and fall back to the existing opaque tint on Linux/GTK, GPUI and TUI. The pure
`sidebarRampFor()` decision is exported for custom chrome.

Both layouts also accept a **floating canvas** (`floatingCanvas`, plus `floatingPanels` right/bottom slots): one
full-window chrome layer carrying the platform material, with the page in one large inset card and no top/left or
rail/content divider lines — layering separates the card from the chrome. The public prop stays opt-in (default
`false`, so the default/classic branch is unchanged), while the demo's own window wrappers pass `floatingCanvas` so
the app uses the Glass Shell design; consumers who opt into floating mode get the corrected card grid (inner
padding matches the classic page column) and line-free chrome. Panels are desktop-only above `collapseBelow` and
app-drawn. `LiquidButton`/`LiquidMenu` add native Liquid Glass controls where nsh exposes
`glassEffect` with automatic Solid Glass fallback; both layouts also gain `sidebarBlur` progressive edges when the
nav overflows. The API, fallback matrix and migration notes are in `INTEGRATION.md`.

A consumer pins this repo as a git submodule at a tag (`sg-v1.8.1`, the Components Preview rail search overlay + progressive edge blur patch on top of `sg-v1.8.0`; `sg-v1.8.0`, adding Batch 1 kit families — `Calendar`/`DatePicker`/`TimeField`, color picker family, `EmojiPicker`, `Carousel` family, `DataTable`, `Tree`, `Scrollbar`, `Toolbar` family, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`/`Drawer` — with live Preview entries, document inventory and tests; `sg-v1.7.2` fixes the left navigation scroll edge — full-height nav scroll under the overlaid brand/search header with top padding and a top-anchored progressive blur ramp; `sg-v1.7.1`, fixing signal-driven `Badge`/`Dot`/`Button` appearance props, adding Badge `info` tone, localizing the NativeShell collapse label, forwarding `Tabs` item / `CardTitle` / `CardDescription` `testID`s and adding `monitor`/`arrow-up-right`/`log-out` icons; `sg-v1.7.0` added `AppShell` `contentMode="fullBleed"` + `topBar`/`topBarPlacement` and `PanelTabs` `parts`/`actions`/`status`/rich `tooltip`; `sg-v1.6.0` added `UnifiedShell` — no top bar, floating native controls migrating between sidebar and main; `sg-v1.5.3` put the Glass Shell + Floating Canvas in the demo's own window; `sg-v1.5.2` added accessible brand/running ink and a hardened icon gate + CI data check; `sg-v1.5.1` added `filter`, `eye` and `eye-off` to `IconName`; `sg-v1.5.0` added the Glass Shell opt-in floating canvas + `floatingPanels`,
`LiquidButton`/`LiquidMenu` with native glass and fallback, and sidebar progressive blur; on top of `sg-v1.4.0`,
Solid Glass AI parity traced from upstream's own agent components, public `PanelTabs` and `TileGrid`, NativeShell
`contentMode`/`secondaryNav`/`onAppearanceChange`, accessible semantic tone ink and 26 additional Lucide icon
names), imports only through a thin local barrel, and points `nsh.json` at the theme and a hidden `titleBar`.
`sg-v1.3.2` inlined the brand icon as a data URI for out-of-app-root submodules; `sg-v1.3.1` added 320px mobile
polish and container-query refinements; `sg-v1.3.0` added AI Elements + Effects + Preview home + Motion page + kit
polish; `sg-v1.2.2` added the transparent native root + behind-window sidebar material; `sg-v1.2.1` added the
real-SVG brand mark/one brand per screen; `sg-v1.2.0` added the complete component kit + motion/i18n; `sg-v1.1.1`
added the native sidebar material; `sg-v1.1.0` introduced the two layouts. The contract — submodule commands, the
two layouts, theme and brand overrides, the 85 headless `nsh/base` components, what consumers still own, the
platform/TUI caveats, pins and migration slices — is [INTEGRATION.md](INTEGRATION.md).

## Run

Requires the NSH CLI (`nsh` 0.10.1 or newer) and, for native macOS, Xcode.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

The web package is a self-contained static site (`index.html` plus content-hashed files and `assets/`); serve the
output directory as-is. The macOS package is **ad-hoc signed** (`--sign -`) and not notarized, so Gatekeeper may
refuse the first launch: right-click the app and choose **Open**, or clear the quarantine flag:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Windows and Linux packages must be built on those hosts (`nsh package --target windows` / `--target linux`);
this macOS host cannot cross-build them, so the release ships no Windows/Linux binaries.

Every page is live: hover, press, select, open a popover, install a component. Nothing is a screenshot.

Demo-only switches (not public API; see [INTEGRATION.md](INTEGRATION.md#demo-and-harness-switches)):
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, with
`?page=`, `?appearance=`, `?shell=native`, `?rail=compact` and `?mobile=1` on the web. `App.tsx` is the only
entry: `NSH_SG_SHELL=native` mounts the native demo with `nsh.json`'s hidden title bar, and
`scripts/capture-macos.sh` passes the variables through.

## Publishing (maintainers)

GitHub Pages serves the `gh-pages` branch at `nsh-solid-glass.jixoai.com`. `scripts/publish-pages.sh` rebuilds
the web package and updates that branch in a temporary git worktree, without touching the branch you have
checked out:

```sh
scripts/publish-pages.sh --dry-run   # build, stage and verify; no commit, no push, temp worktree removed
scripts/publish-pages.sh --no-push   # build and commit on local gh-pages; do not push
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

The branch root is the site itself: `index.html`, the content-hashed files, `browser/`, `assets/`, plus `CNAME`
(`nsh-solid-glass.jixoai.com`) and `.nojekyll`. The script replaces the old tree, commits only when the content
changed, and removes its temporary worktree and build directory on exit. `--dry-run` prints the staged paths and
required files, then cleans up; it is safe to re-run. Set `NSH_BIN` to use a specific `nsh` binary, or
`PAGES_BRANCH`/`PAGES_CNAME` to target another branch or domain.

The [release](https://github.com/jixoai/nsh-solid-glass/releases/latest) is built from the same source: the web
package zipped at its root, the ad-hoc signed macOS `.app`, and `SHA256SUMS.txt`.

## Continuous corners

Superellipse corners are the app-wide default. nsh 0.10 has no global corner switch — the curve is per view — so every component that draws a radius carries it itself:

- Style objects spread `...corners(radius)` from `src/sg/materials.ts`, which sets `borderRadius: radius` and `borderCurve: "continuous"`. That covers materials, the shell, every page (showcase included), the preview panel and each part style (`tabStyle`, `indicatorStyle`, `trackStyle`, `thumbStyle`, `cellStyle`, `listStyle`, …). No rounded view relies on a parent's curve, and `borderCurve` is never repeated beside the spread.
- Class-ish strings with a `rounded` utility also carry `corner-squircle` (nsh's class for `borderCurve: "continuous"`): `class`, `className`, `*Class` props and variables, including template literals, conditional expressions and props split over lines. Pills (`rounded-full`, half-height radii) stay pills.
- Windows and GPUI fall back to circular corners of the same radius; iOS, Android, macOS, Linux and Chromium web draw the superellipse. Radius values are unchanged.
- On web, nsh draws the superellipse only when `radius × 1.528 <= min(width, height) / 2`. A pill (`R.pill`) or a view constrained by that rule falls back to a circular corner, and a clip over `backdrop-filter`ed children keeps the circular shape (`nsh-curve-clip`). The curve is set everywhere; not every web view is visibly superelliptical.

Nested radii are concentric: inner radius = outer radius − inset, expressed with `concentric(outer, inset)` from `src/sg/motion.ts` rather than inline subtraction.

`node scripts/check-corners.mjs` enforces these rules over tracked `src/**` — template, conditional and multiline class props, per-corner radii and the concentric rule included; comments and prose are not styles — and CI runs it.

## Motion, i18n and quantified gates

- **Motion:** one vocabulary in `src/sg/motion.ts` — solid-glass's `150ms ease-out` colours/shadows, `220ms cubic-bezier(0.22, 1, 0.36, 1)` float-in, `240ms ease-out` fade; shadcn/tw-animate-css 200ms `fade/zoom/slide` popups (native `popupStartingStyle`/`popupEndingStyle` + `popupMotion()`); SmoothUI's ease-out quint and 200–300ms range. Page switches use nsh 0.10 shared elements (`sharedBounds`/`sharedTransition`) and a glass-panel BlurIn/BlurOut (14px blur, 14pt travel, 280ms, alternating down/up) in both layouts.
- **i18n:** `locales/*.en.yml` + `*.zh-CN.yml` via `nsh/i18n`; every visible string/aria label/sample label uses `t()`; both shells carry `LanguageSwitcher` (`跟随系统 / English / 简体中文`), and `?lang=` / `NSH_SG_LOCALE` selects a launch locale.
- **Gates:** `node scripts/check-icon.mjs` (1024 RGBA icons, macOS 824/1024 inset, nsh.json mapping, no file-asset import in any form in `src/sg/**`, `BRAND_ICON_SRC` decodes byte-identical to `assets/icon.svg`), `node scripts/gen-icon-data.mjs --check` (generated inline module matches `assets/icon.svg` byte for byte), `node scripts/gen-lucide.mjs --check` (Lucide 1.61.0 pinned tarball + generated table matches), `check-motion.mjs` (shared durations, PageStack/sharedBounds wiring, transitions), `check-i18n.mjs` (en/zh-CN key + placeholder parity, no bare copy), `check-corners.mjs` (continuous + concentric), `check-kit-coverage.mjs` (every public kit/AI/effects export in the preview catalog, `INTEGRATION.md` and tests), `check-ai-parity.mjs` (upstream Solid Glass AI radii, paddings, gaps, type sizes and exports; `research/solid-glass-ai-parity.md`), `check-contrast.mjs` (semantic tone, brand and running ink plus destructive actions clear WCAG AA in light/dark on background, card and panel; text 4.5:1, meaningful marks 3:1), `check-version.mjs` (Solid Glass release version matches `nsh.json` and both shells show it), `check-kit-contracts.mjs` (progress clipping/transform, reactive toast placement mapping, Dialog centering, Sheet no-CSS-motion, menu rows, Select chevron, BorderBeam conic gradient, BlurText/SpotlightCard motion, symmetric FluidHighlight padding, themed DataTable header), `lint-solid-glass.mjs` (consumer-runnable `standard-select` style lint, `--root <app>`), `check-neutrality.mjs`; the gates ship `--self-test` where they assert red paths, and CI runs them all including `check-icon.mjs --self-test` and `gen-icon-data.mjs --check`. The header shows both **Solid Glass v1.8.1** and **NSH 0.10.1**; releases live at <https://github.com/jixoai/nsh-solid-glass/releases>.

## Neutrality gate

`node scripts/check-neutrality.mjs` scans every tracked path and text file for prior-product and private-kit identifiers (names, private hosts, app id, legacy page ids) and exits non-zero on a hit; CI runs it. Keep copy, sample data and docs neutral: fictional names, reserved `.test` hosts, no private links.

## Attribution

- **Repository license:** MIT, Copyright (c) 2026 jixoai — see [LICENSE](LICENSE) and [NOTICE](NOTICE).
- **Solid Glass theme:** transcribed from [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT); the exact commit and CSS blob hash are in `theme/solid-glass.lock.json`.
- **Solid Glass agent/AI components:** the parity set in `src/sg/kit/solid-ai.tsx` / `ai.tsx` traces upstream solid-glass's own MIT agent components at the same pinned commit; rebuilt as original nsh TSX, no upstream source copied.
- **AI Elements:** patterns and naming are inspired by [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); every component here is an independent Solid Glass/nsh TSX implementation — no upstream code is copied.
- **Effects:** inspired by [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0); reimplemented natively with nsh Canvas, Shader and motion — no copied source, no React/Motion/GSAP/Three dependency. Attribution and the platform fallback matrix live in `research/reactbits.md`.
- **Liquid Glass controls:** the design vocabulary is studied from Liquid Glass UI (MIT) and Glass-HQ (MIT); `LiquidButton`/`LiquidMenu` are independent nsh TSX on the native `glassEffect` the runtime exposes, with no copied source, shader or asset. The tier/fallback matrix and evidence boundary live in `research/liquid-glass.md`.
- **SmoothUI:** motion timing ideas (ease-out quint, 200–300 ms range, blur focus) referenced in `src/sg/motion.ts`.

## Runtime pin

This demo is pinned to **nsh 0.10.1 (`b799cb0`)** — the published release is the baseline; no source build is required. `nsh check`, `nsh test` and `nsh build` run against it. `scripts/check-nsh-release.mjs` reports the latest GitHub release so the pin can be re-tested when a newer release lands; before moving the pin, re-run the three commands and update the runtime copy in README, AGENTS and the shell/page chips.

## Platform scope

Target platforms are **every nsh platform**: macOS, Windows, Linux/GTK, iOS, Android and web. GPUI and TUI are documented embedding targets, not app packages. The material is the same everywhere; each backend draws what it can and says so:

- **Window chrome.** Desktops run a hidden system title bar (`nsh.json` `window.titleBar`), and the app's top row is the native `nsh/base` `TitleBar`: drag, double-click, traffic-light/caption-button room and full-screen reflow come from the runtime. Web, iOS and Android have no window controls, so the app bar uses `APP_BAR_HEIGHT + safeAreaInsets().top`.
- **Window material.** System material is opt-in per view where it exists (`macos={{ backdrop }}`, `windows={{ backdrop }}`, `ios={{ backdropMaterial }}`); the layout roots are transparent on native glass while the content column carries an opaque `background`, so the desktop shows through the sidebar and light/dark pages remain readable. In both layouts the left sidebar/rail is the native material alone on macOS/Windows/iOS (macOS `behindWindow`; a drawer over the page uses `withinWindow`; iOS pairs the material with a positive blur radius, and NativeShell's sidebar top band uses the sidebar material). The token fill and `backdropFilter` are the fallback on web/Linux/Android and in a terminal (a GPUI embed reports its host OS and draws no material; pass `nativeGlass={false}` for that fallback). On Windows the system blur needs Windows 11 and `"window": { "transparent": true }` — the demo's `nsh.json` sets it. Linux/GTK uses the opaque progressive ramp automatically; a GPUI host passes `mode: "fallback"` because it reports its host OS.
- **Safe areas and width.** `safeAreaInsets()` / `env(safe-area-inset-*)` keep content clear of notches, status bars and home indicators. Below 960 pt the rail collapses to icons; below 600 pt (or a compact size class) it becomes a drawer with a menu button, so the path to every page survives. Only the content region scrolls.
- **Verification boundary.** macOS and web are measured on this host (screenshots and commands in the change evidence). Windows/Linux/iOS/Android follow the installed 0.10.1 types and docs; they are documented-only here and are not marked verified.

## Platform matrix

| Target | Backdrop blur | Window chrome / safe areas | Verdict |
| --- | --- | --- | --- |
| macOS 14+ | a masked `backdropFilter` draws the blur alone at its exact radius; `macos={{ backdrop }}` adds an `NSVisualEffectView` material; continuous corners native | hidden title bar + native `TitleBar`; `titleBar()` reports traffic-light room; safe areas 0 in a normal window | ship, measured |
| Web | CSS `backdrop-filter` and `mask-image` (closest to the source); continuous corners where CSS `corner-shape` exists (Chromium) | no window chrome; app bar + container size; `TitleBar`/`titleBar()` report 0 | ship, measured |
| Windows 10 1809+ / 11 | every filter including backdrop; `windows={{ backdrop }}` shows Windows 11's blur only through a transparent window (`window.transparent: true` is set in `nsh.json`); circular corners of the same radius | hidden title bar + native `TitleBar`; caption buttons at the right; safe areas 0 | ship, documented-only |
| Linux GTK 4.14+ | none; `maskImage` and continuous corners are drawn; window `backdrop` draws no material | hidden title bar; GTK places its window buttons by the decoration layout; safe areas 0 | opaque fallback, documented-only |
| iOS 15+ | masked blur at its exact radius; `ios={{ backdropMaterial }}` picks the system material; Liquid Glass on iOS 26; continuous corners | no window chrome; app bar + `safeAreaInsets().top`; notch/home insets | ship, documented-only |
| Android 12+ | system material from API 31, radius approximated; continuous corners | no window chrome; app bar + system-bar and cutout insets | ship from API 31, documented-only |
| GPUI embed | none; `maskImage` and continuous corners are dropped | host app owns the window; safe areas 0 | not suitable for the blur; opaque tint |
| TUI | none; cells only | no window chrome; safe areas 0 | keyboard-first, opaque tint |

## Runtime note

The 0.10.1 release ships the full `nsh/base` set this gallery uses: the generated type file declares 85 component exports — 80 const JSX components, 4 function JSX components and the `AlertDialog` module — including Accordion, Slider, NumberInput, Toggle, Toolbar, Select, Tree and RichEditor. `nsh build` compiles against the release runtime; where a component is genuinely absent, the page says so instead of falling back to a source build.

## Upstream theme pin

`theme/solid-glass.json` is transcribed from [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) at the commit recorded in `theme/solid-glass.lock.json` — commit and date, `src/solid-glass.css` blob SHA and SHA-256, bytes, lines, MIT license and the `NOTICE.md` reference.

```sh
node scripts/check-upstream-pin.mjs --check   # network: pinned CSS hash + token parity
node scripts/check-upstream-pin.mjs --local   # offline: lock shape + token counts
```

Updating the pin:

1. `--check` reports that upstream moved and/or lists token drift (missing, extra, changed).
2. Inspect the diff; decide whether the theme should follow.
3. `node scripts/check-upstream-pin.mjs --update <commit-or-branch>` rewrites the lock (commit, date, blob SHA, SHA-256, counts) and prints the token drift hints. It does not edit the theme.
4. Reconcile `theme/solid-glass.json` by hand: keep `var()` values resolved, follow the lock's `rounding` note, and record any deliberate omission in the lock's `omitted` field.
5. Run `nsh check`, `nsh test`, `nsh build`, then `--check` again; commit the lock and theme together.

`primary-solid`/`mark-solid` (percentages) and `glass-blur`/`glass-blur-control` (filter lists) are carried for parity but not exposed by nsh's `token()`, which returns colours, numbers and font families; the lock lists them under `unmapped`. The upstream `font-sans`/`font-mono`/`font-heading` stack is intentionally not transcribed — nsh keeps the platform UI font — and the lock's `omitted` entries give the reasons.

## Upstream

- Solid Glass: [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass), MIT. Tokens transcribed; no CSS is shipped or imported.
- NSH: [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. The icon table is generated from Lucide (ISC) by NSH's own tooling.
