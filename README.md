<div align="center">

# nsh-solid-glass

**Solid Glass — a shadcn/ui theme — rebuilt as a native NSH component library.**

A live, end-to-end answer to one question: can a CSS glass theme survive outside a browser engine?
**Yes.** One theme, **244 public components across 30 modules**, **3 native window shells**, **22 live pages**, **113 interactive Preview entries** — rendered by native AppKit / Win32 / GTK / UIKit / Android views and WebAssembly. No webview, no screenshots.

[Live demo](https://nsh-solid-glass.jixoai.com/) · [Downloads](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Integration contract](INTEGRATION.md) · [Theme JSON](theme/solid-glass.json) · [License](LICENSE)

**Languages**  
English · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

**Runtime** NSH 0.10.1 (`b799cb0`) · **Release** sg-v1.8.1 · **License** MIT

</div>

## Screenshots

| Components Preview — light | Components Preview — dark |
| --- | --- |
| ![Components Preview, light theme](docs/screenshots/preview-light.png) | ![Components Preview, dark theme](docs/screenshots/preview-dark.png) |
| **NativeShell — light** | **UnifiedShell — dark** |
| ![NativeShell layout, light theme](docs/screenshots/native-shell-light.png) | ![UnifiedShell layout, dark theme](docs/screenshots/unified-shell-dark.png) |
| **AI Elements — light** | **Forms — light** |
| ![AI Elements, light theme](docs/screenshots/ai-light.png) | ![Forms, light theme](docs/screenshots/forms-light.png) |
| **Effects — dark** | **Progressive Blur — dark** |
| ![Effects, dark theme](docs/screenshots/effects-dark.png) | ![Progressive Blur, dark theme](docs/screenshots/progressive-blur-dark.png) |

Every image is a live build of this repository. Nothing on any page is a static mock.

## At a glance

| | |
| --- | --- |
| **Public layer** | `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; one barrel at `src/sg/index.ts` |
| **Component kit** | 244 public components in 30 modules; every export covered by the live Preview catalog, `INTEGRATION.md` and tests |
| **Live demo** | 22 pages; **Components Preview** is home with 113 catalog entries, variant/state pickers, light/dark, en/zh-CN |
| **Shells** | `AppShell` (Glass Shell / Floating Canvas), `NativeShell`, `UnifiedShell` |
| **Platforms** | macOS, Windows, Linux/GTK, iOS, Android, web; GPUI and TUI as documented embed targets |
| **Verification** | 315 tests in 44 test files; `nsh check`, `nsh build`, CI, and quantified repository gates |
| **Runtime & release** | nsh 0.10.1 (`b799cb0`), release `sg-v1.8.1` |

## Why this exists

Solid Glass is a shadcn/ui theme whose look comes from four rules:

1. **The finish is at the edge** — rim, inner hairline, outer edge, contact and shade; never a gradient across a face.
2. **Heavy, not airy** — neutral grey; blur softens what is behind without boosting its colour.
3. **Depth is thickness** — panel < card < popover; thicker surfaces are more opaque.
4. **One state** — hovered, selected and held-open wear the same small pane of clear glass.

NSH renders native views with a CSS-shaped style model. The load-bearing ingredients all exist: token JSON parsing with `oklch()`, alpha and `color-mix()`; multi-layer `boxShadow` with inset rims; `backdropFilter` with masked progressive blur; `maskImage`, gradients, filters, transforms and transitions; and `borderCurve: "continuous"` for superellipse corners.

What had to be rebuilt is the **headless component layer**: `nsh/base` owns behaviour and exposes parts, while every colour, radius, surface and state style is app-owned. This repository is that layer, released as a versioned public surface that other NSH apps can vendor.

Two honest boundaries:

- **Platform fallback.** Linux/GTK and GPUI draw no backdrop blur, and GPUI drops `maskImage`; the progressive-blur stack ships an explicit opaque tint there (`mode: "fallback"`). Android 12+ uses the system material and approximates the blur radius.
- **Electron shell APIs** (tray, auto-update, IPC) are a separate track, not part of this style demo.

## What is inside

- **Material system** — `theme/solid-glass.json` transcribed from upstream `deeplethe/solid-glass` at the commit in `theme/solid-glass.lock.json`; `src/sg/materials.ts` exposes every surface recipe (`panel`, `popover`, `control`, `field`, `primary`, `ink`, `well`, `knob`, `selected`, `hovered`, `pressed`, `badge`, `toneInk`, …) and `corners(radius)`.
- **Motion system** — `src/sg/motion.ts` holds the shared `MOTION` timings/curves, `motion()`, `concentric(outer, inset)`, `popupMotion()` and `blurReveal()`. Page switches use nsh 0.10 shared-element transitions plus a 14 pt / 14 px / 280 ms glass BlurIn/BlurOut.
- **Complete Solid Glass kit** — actions, display, forms, navigation, overlays, data collections, toolbars, menus and layout parts:
  - **Actions & display:** `Button`, `IconButton`, `Link`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Avatar`/`AvatarGroup`, `Skeleton`, `Spinner`, `Alert`, `Empty`, `Table`, `Kbd`, `Separator`.
  - **Forms:** `Input`, `Textarea`, `Label`, `FormField`, `Select`, `Combobox`, `Calendar`, `DatePicker`, `TimeField`, `ColorPicker`/`ColorArea`/`ColorSlider`/`ColorField`/`ColorSwatch`/`ColorEyeDropper`, `EmojiPicker`, plus normalized `Switch`/`Checkbox`/`Radio`/`RadioGroup`/`NumberInput`/`OtpInput`/`Slider`/`Progress`.
  - **Navigation & overlays:** `Tabs`, `Segmented`, `PanelTabs`, `Accordion`, `Collapsible`, `Breadcrumb`, `Pagination`, `ScrollArea`, `ResizablePanelGroup`, `Carousel` family, `Toolbar` family, `MenuBar`/`MenuButton`/`Submenu`, `AspectRatio`, `Drawer`, `Popover`, `Dialog`/`ConfirmDialog`, `DropdownMenu`, `ContextMenu`, `Sheet`, `HoverCard`, `Tooltip`, `Command`, `Toast`.
  - **Data collections:** `DataTable`, `Tree`, `Scrollbar`, `TileGrid` — virtualized where the runtime supports it, themed from tokens, keyboard and selection intact.
  - **AI Elements:** `Bubble`, `Message`, `MessageScroller`, `Attachment`, `InputGroup`, `CodeBlock`, `Trace`, `Marker`, `Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`, plus the upstream Solid Glass agent surfaces in `solid-ai.tsx` (`Composer`, `StepGroup`, `DiffView`, `AskCard`, `ContextRing`, `StatusGlyph`, `TurnStatus`, `TaskNotice`, `Tag`, `AgentPanel`, `Questionnaire`).
  - **Effects:** `Aurora`, `Particles`, `BorderBeam`, `CountUp`, `BlurText`, `SpotlightCard` — native Canvas/Shader/motion implementations.
  - **Motion pieces:** `NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`.
  - **Liquid Glass controls:** `LiquidButton`, `LiquidMenu` use native `glassEffect` where nsh exposes it (iOS 26+/macOS 27+/Android API 33+) and fall back to Solid Glass controls elsewhere.
- **Three window shells** on one navigation contract — see [Public layer / integration](#public-layer--integration).
- **Bilingual demo UI** — every visible string lives in `locales/*.en.yml` and `*.zh-CN.yml` through `nsh/i18n`; `LanguageSwitcher` is part of both shells. (`?lang=zh-CN` / `NSH_SG_LOCALE=zh-CN` selects a launch locale.)
- **Icons** — Lucide only, generated from pinned `lucide-static@1.61.0` into `src/sg/lucide.ts`; the app icon is drawn by `GlassMark` from an inline SVG data URI so out-of-app-root submodules build cleanly.

## Public layer / integration

The public layer is `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` is its only entry. `src/pages/**`, `src/shell/**`, `src/preview/**` and `App.tsx` are the demo gallery only.

Pin it as a git submodule at a tag and import one thin local barrel:

```sh
git submodule add https://github.com/jixoai/nsh-solid-glass.git vendor/nsh-solid-glass
git -C vendor/nsh-solid-glass checkout sg-v1.8.1
git add .gitmodules vendor/nsh-solid-glass
git commit -m "vendor nsh-solid-glass at sg-v1.8.1"
```

The full contract — layout choice, theme/brand overrides, component inventory, platform/TUI caveats, pins and migration slices — is [INTEGRATION.md](INTEGRATION.md).

### Three layouts, one nav contract

- **`AppShell`** — Glass Shell / Floating Canvas. Full-width `TitleBar`, a rail that collapses to icons or a drawer, a status dock with a progressive ramp, and an opt-in floating canvas card (`floatingCanvas`, `floatingPanels`, `contentMode="fullBleed"`, `topBar`).
- **`NativeShell`** — Native Vibrancy. One unified vibrancy chrome with traffic lights in the sidebar band, grouped 192 pt sidebar with counts, collapsing sidebar, full-pill toolbar actions, Windows horizontal nav strip, phone bottom bar with More sheet.
- **`UnifiedShell`** — Unified Toolbar. No top bar; full-height sidebar (expanded or unmounted — never a compact rail) beside main content, native window controls floating over whichever pane owns the window edge.

In both left-sidebar layouts the sidebar/rail is the platform's own material on macOS/Windows/iOS, with the token tint and blur as the fallback on web/Linux/Android/terminal. The nav `Scroll` starts at the sidebar's top edge under an overlaid brand/search header, with matching scroll padding and a progressive `sidebarBlur` top ramp that covers the header area (following Apple's scroll-edge practice). `sidebarBlur="auto"` mounts three-layer masked ramps only while the nav overflows; `"always"` / `"off"` are explicit modes.

### Continuous corners and motion

- **Continuous corners everywhere.** Every view with a radius carries `borderCurve: "continuous"` in its own style (`...corners(r)` from `src/sg/materials.ts`) or `corner-squircle` on every `rounded` class. Nested radii are concentric via `concentric(outer, inset)`. `scripts/check-corners.mjs` enforces this across tracked `src/**`.
- **One motion vocabulary.** Durations and curves come from `MOTION`; raw transition literals are confined to `motion.ts` and `page-transition.tsx`; popups pair native starting/ending styles; page switches go through `PageStack` with shared bounds and paired BlurIn/BlurOut. `scripts/check-motion.mjs` enforces it.

## Platform support

Target platforms are **every NSH platform**: macOS, Windows, Linux/GTK, iOS, Android and web. GPUI and TUI are documented embed targets, not app packages. The material is the same everywhere; each backend draws what it can and says so. Per-platform detail lives in [`research/platform-matrix-0.10.md`](research/platform-matrix-0.10.md).

| Target | Backdrop blur / material | Corners | Window chrome & safe areas | Status |
| --- | --- | --- | --- | --- |
| **macOS 14+** | masked `backdropFilter` at exact radius; `macos={{ backdrop }}` system material; Liquid Glass via `glassEffect` | native continuous | hidden title bar + native `TitleBar`; traffic-light room via `titleBar()` | **measured** on this host |
| **Web (WASM)** | CSS `backdrop-filter` + `mask-image`; closest to the source CSS | continuous where Chromium supports `corner-shape` | no window chrome; app bar + container width; `titleBar()` reports 0 | **measured** on this host |
| **Windows 10 1809+ / 11** | CSS filters including backdrop; `windows={{ backdrop }}` needs a transparent window (set in `nsh.json`); circular corners of the same radius | circular | hidden title bar + native `TitleBar`; caption buttons right; safe areas 0 | documented only |
| **Linux GTK 4.14+** | **no backdrop blur**; `maskImage` and continuous corners drawn; responsive opaque fallback ramp | native continuous | hidden title bar; GTK decoration layout places buttons | documented only |
| **iOS 15+** | masked blur at exact radius; `ios={{ backdropMaterial }}` system material; Liquid Glass on iOS 26+ | native continuous | no window chrome; app bar + `safeAreaInsets().top`; notch/home insets | documented only |
| **Android 12+** | system material from API 31, blur radius approximated; continuous corners | native continuous | app bar + system-bar and cutout insets | documented only |
| **GPUI embed** | **none**; `maskImage` and continuous corners dropped | circular | host owns window, chrome and menus | embed target |
| **TUI** | none; cells only | not drawn | no window chrome; opaque fallback tint | embed target |

Verified on this host means screenshots and commands were run here: **macOS and web**. Windows, Linux, iOS and Android follow the installed 0.10.1 types and docs and are not claimed as verified.

## Run it locally

Requires the NSH CLI (`nsh` 0.10.1 or newer) and Xcode for native macOS builds.

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
nsh package --target web -o .nsh/out              # static site: .nsh/out/NSH Solid Glass/
nsh package --target macos --sign - -o .nsh/out   # ad-hoc signed: .nsh/out/NSH Solid Glass.app
```

The web package is a self-contained static site (`index.html` plus content-hashed files and `assets/`). The macOS package is ad-hoc signed and not notarized; if Gatekeeper refuses the first launch, right-click → **Open**, or run:

```sh
xattr -dr com.apple.quarantine "NSH Solid Glass.app"
```

Windows and Linux packages must be built on those hosts (`nsh package --target windows` / `--target linux`); this macOS host cannot cross-build them.

**Demo-only launch switches** (not public API):
`NSH_SG_PAGE`, `NSH_SG_APPEARANCE`, `NSH_SG_SHELL=native|unified`, `NSH_SG_RAIL=compact`, `NSH_SG_MOBILE=1`, `NSH_SG_LOCALE=en|zh-CN`;
web equivalents: `?page=`, `?appearance=`, `?shell=native|unified`, `?rail=compact`, `?mobile=1`, `?lang=en|zh-CN`; Preview deep links: `?entry=Button&variant=primary&state=default&theme=dark`.

## Verification and quality gates

Everything below runs locally and in GitHub Actions on every push/PR:

```sh
nsh check
nsh test                 # 315 tests in 44 files
nsh build
node scripts/check-neutrality.mjs
node scripts/lint-solid-glass.mjs --root . --self-test
node scripts/check-corners.mjs
node scripts/check-icon.mjs --self-test
node scripts/gen-icon-data.mjs --check
node scripts/gen-lucide.mjs --check
node scripts/check-motion.mjs
node scripts/check-i18n.mjs
node scripts/check-version.mjs --self-test
node scripts/check-kit-contracts.mjs --self-test
node scripts/check-kit-coverage.mjs --self-test
node scripts/check-ai-parity.mjs --self-test
node scripts/check-contrast.mjs --self-test
node scripts/check-upstream-pin.mjs --check
```

What the gates enforce, briefly:

- **Neutrality** — no prior-product or private-kit identifiers in tracked paths or text.
- **Corners** — continuous curve on every radius; concentric nested radii; no raw arithmetic in `corners(...)`.
- **Icons** — 1024 RGBA app icons with macOS 824/1024 inset; inline brand SVG byte-identical to `assets/icon.svg`; no file-asset imports in `src/sg/**`; Lucide table matches pinned 1.61.0.
- **Motion** — no raw transition duration/property/timing literals outside `motion.ts`/`page-transition.tsx`; `PageStack` wiring in both layouts.
- **i18n** — en/zh-CN key and placeholder parity; no bare visible JSX copy in pages/preview/shell.
- **Kit coverage** — every public export appears in the Preview catalog, `INTEGRATION.md` and at least one test.
- **AI parity** — upstream Solid Glass AI radii, paddings, gaps, type sizes and exports stay pinned at 110 probes.
- **Contrast** — semantic tone, brand and running ink clear WCAG AA (4.5:1 text, 3:1 marks) in light/dark on background, card and panel.
- **Version** — `src/sg/version.ts`, `nsh.json` and both shells agree (`sg-v1.8.1`).
- **Kit contracts** — progress clipping/transform, reactive toast placement, Dialog centering, Sheet native motion, menu rows, Select caret, BorderBeam conic gradient, BlurText/SpotlightCard rAF loops, symmetric FluidHighlight padding, themed DataTable header.
- **Consumer lint** — `lint-solid-glass.mjs --root <app>` flags raw `nsh/base` `Select`/`Combobox` imports in consumer UI files in favor of the Solid Glass layer.
- **Upstream pin** — `theme/solid-glass.json` matches the pinned upstream CSS hash and token counts.

## Repository map

| Path | What it is |
| --- | --- |
| `theme/solid-glass.json`, `theme/solid-glass.lock.json` | Upstream Solid Glass tokens + hash pin and reconciliation notes |
| `src/sg/**` | **Public layer**: materials, motion, kit, AI elements, effects, icons, layouts, progressive blur, page transition, version |
| `src/sg/index.ts` | The single public barrel |
| `src/preview/**` | Components Preview manifest (113 entries), renderers, specs and panel |
| `src/pages/**`, `src/shell/**`, `App.tsx` | Demo gallery and window wrappers (not part of the public version) |
| `locales/**` | Bilingual demo copy (`en`, `zh-CN`) by `nsh/i18n` |
| `scripts/**` | Quantified gates, icon/Lucide generators, capture and Pages publishing scripts |
| `research/**` | Platform matrix, AI parity matrix, ReactBits/Liquid Glass research and archived probes |
| `openspec/**` | Change proposals, specs and task archives |
| `docs/screenshots/**` | Current README screenshots, captured from a live build |
| `INTEGRATION.md` | Consumer contract: layouts, theming, brand overrides, inventory, pins, migration notes |
| `AGENTS.md` | Repository constraints and build gate |

## Publishing (maintainers)

GitHub Pages serves the `gh-pages` branch at `nsh-solid-glass.jixoai.com`. `scripts/publish-pages.sh` rebuilds the web package and updates that branch in a temporary worktree without touching your checked-out branch:

```sh
scripts/publish-pages.sh --dry-run   # build, stage, verify; no commit or push
scripts/publish-pages.sh --no-push   # build and commit locally
scripts/publish-pages.sh             # build, commit and push origin gh-pages
```

GitHub Releases carry `nsh-solid-glass-web.zip` (static site at its root), `nsh-solid-glass-macos-arm64.zip` (ad-hoc signed app) and `SHA256SUMS.txt`, built from the tagged commit.

## Runtime and upstream pins

- **NSH runtime:** pinned to **0.10.1 (`b799cb0`)**, the published release. `nsh check`, `nsh test` and `nsh build` run against it; `scripts/check-nsh-release.mjs` reports newer releases so the pin can be re-tested before moving. The 0.10.1 `nsh/base` type file declares 85 component exports (80 const JSX components, 4 function JSX components and the `AlertDialog` module).
- **Solid Glass theme:** transcribed from [`deeplethe/solid-glass`](https://github.com/deeplethe/solid-glass) at the commit in `theme/solid-glass.lock.json` (blob SHA, SHA-256, byte/line counts, license and omissions recorded). `src/sg/materials.ts` never hard-codes hex values; colours flow from `token()`.
- **Update the theme pin:** run `node scripts/check-upstream-pin.mjs --check` → inspect token drift → `--update <commit-or-branch>` → reconcile `theme/solid-glass.json` by hand (resolve `var()`, follow the lock's rounding/omission notes) → run the full build gate → commit lock + theme together.

## Attribution

- **Repository license:** MIT, Copyright (c) 2026 jixoai — see [LICENSE](LICENSE) and [NOTICE](NOTICE).
- **Solid Glass theme:** [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT). Tokens transcribed; no CSS is shipped or imported.
- **Solid Glass agent/AI components:** traced from upstream Solid Glass's own MIT agent components at the pinned commit; rebuilt as original nsh TSX in `src/sg/kit/ai.tsx` and `solid-ai.tsx`, no upstream source copied. Parity matrix: [`research/solid-glass-ai-parity.md`](research/solid-glass-ai-parity.md).
- **AI Elements:** pattern and naming inspiration from [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); every component is an independent Solid Glass/nsh TSX implementation.
- **Effects:** inspired by [ReactBits](https://www.reactbits.dev/) (MIT + Commons Clause v1.0); reimplemented natively with Canvas, Shader and motion — no copied source, no React/Motion/GSAP/Three dependency. Matrix: [`research/reactbits.md`](research/reactbits.md).
- **Liquid Glass controls:** design vocabulary studied from Liquid Glass UI (MIT) and Glass-HQ (MIT); independent nsh TSX on the native `glassEffect` API. Notes: [`research/liquid-glass.md`](research/liquid-glass.md).
- **SmoothUI:** motion timing ideas (ease-out quint, 200–300 ms range, blur focus) referenced in `src/sg/motion.ts`.
- **NSH:** [longbridge/nsh](https://github.com/longbridge/nsh), Apache-2.0. The Lucide icon table is generated from pinned `lucide-static` (ISC) by this repository's own script.
