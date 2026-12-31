<div align="center">

# nsh-solid-glass

**Solid Glass — a shadcn/ui theme — rebuilt as a native NSH component library.**

One theme, **281 components · 3 window shells · 22 live pages**, rendered with native AppKit / Win32 / GTK / UIKit / Android views and WebAssembly. No webview, no static mock.

[Live demo](https://nsh-solid-glass.jixoai.com/) · [Downloads](https://github.com/jixoai/nsh-solid-glass/releases/latest) · [Integration](INTEGRATION.md) · [Theme JSON](theme/solid-glass.json)

**Languages**  
English · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Español](README.es.md) · [العربية](README.ar.md) · [Português (Brasil)](README.pt-BR.md) · [Italiano](README.it.md)

NSH 0.11.1 (`9b9260c`) · release `sg-v2.13.2` · MIT

</div>

## Design language

| Components Preview — light | Controls — light |
| --- | --- |
| ![Components Preview, light theme](docs/screenshots/preview-light.webp) | ![Controls, light theme](docs/screenshots/controls-light.webp) |
| **Forms — light** | **Navigation — light** |
| ![Forms, light theme](docs/screenshots/forms-light.webp) | ![Navigation, light theme](docs/screenshots/navigation-light.webp) |
| **Progressive Blur — light** | **NativeShell — light** |
| ![Progressive Blur, light theme](docs/screenshots/progressive-blur-light.webp) | ![NativeShell, light theme](docs/screenshots/native-shell-light.webp) |
| **Overlays — dark** | **Components Preview — dark** |
| ![Overlays, dark theme](docs/screenshots/overlays-dark.webp) | ![Components Preview, dark theme](docs/screenshots/preview-dark.webp) |
| **Collections — dark** | **UnifiedShell — dark** |
| ![Collections, dark theme](docs/screenshots/collections-dark.webp) | ![UnifiedShell, dark theme](docs/screenshots/unified-shell-dark.webp) |
| **AI Elements — dark** | **Effects — dark** |
| ![AI Elements, dark theme](docs/screenshots/ai-dark.webp) | ![Effects, dark theme](docs/screenshots/effects-dark.webp) |

Every image is a live build of this repository. **Stale-screenshot caveat:** the 12 screenshots predate the unified shell header (brand in the top bar); they need recapturing at the next release and are not part of the current header change.

## Highlights

- **Native materials, one theme.** Colours come from `theme/solid-glass.json` through `token()`; surfaces follow the Solid Glass edge recipe (rim + inner hairline + outer edge + contact + shade), never a gradient across a face. Panel < card < popover by thickness.
- **Complete component kit.** 281 public components in 39 modules: actions, display, forms (date/time, color picker, emoji, OTP, number), navigation, overlays, data collections, toolbars/menus, AI Elements, effects, HUD primitives, motion pieces and Liquid Glass controls.
- **Three window shells, one contract.** `AppShell` (Glass Shell / Floating Canvas), `NativeShell` (native vibrancy, grouped sidebar, phone bottom bar) and `UnifiedShell` (unified toolbar, floating native window controls) share one internal core (`src/sg/shell-core.tsx`) and one prop contract: `contentMode: "padded" | "fill"`, `statusLeft`/`statusRight`/`showStatusBar`, `onCollapsedChange`, `sidebarBlur`, `floatingCanvas`/`floatingPanels`. Pick one by product shape — [INTEGRATION.md](INTEGRATION.md) has the decision matrix.
- **Continuous corners & shared motion.** Every radius carries `borderCurve: "continuous"` (superellipse); nested radii stay concentric. All timings and curves come from `MOTION`; page switches use shared bounds with a paired glass blur.
- **Progressive blur.** Multi-layer masked backdrop blur for headers, docks and sidebar edges, with scroll-aware auto ramps and an opaque fallback where no backdrop blur exists.
- **Platform-honest.** macOS, Windows, Linux/GTK, iOS, Android and web; GPUI and TUI are documented embed targets. macOS, Windows and web are measured on real hosts; other platforms are documented only. On Windows 11 the demo opens an opaque framed Mica window (`<Window transparent={false} backdrop="window">` with `capabilities.windows: true`), so nsh draws its native caption buttons and all three shells wash the window material (`windowBackdrop="window"`) with no per-view blur.
- **Bilingual demo UI.** Every visible string lives in `locales/*.en.yml` and `*.zh-CN.yml`, switched at runtime via `nsh/i18n`.
- **Quantified gates.** 1062 tests in 81 files plus repository gates (corners, motion, i18n, kit coverage, contrast, AI parity, version, consumer lint, upstream pin) run in CI.

## At a glance

| | |
| --- | --- |
| **Components** | 281 public components in 39 modules · 140 interactive Preview entries |
| **Pages** | 22 live pages — Components Preview is home |
| **Shells** | `AppShell` · `NativeShell` · `UnifiedShell` (one shared contract + core) |
| **Tests** | 1062 in 81 files; `nsh check` · `nsh test` · `nsh build` in CI |
| **Runtime & release** | nsh 0.11.1 (`9b9260c`) · `sg-v2.13.2` |

## Run it

```sh
nsh build
nsh run --target web --port 8791
nsh run --target macos --window-size 1440x900
```

Requires the NSH CLI (`nsh` 0.11.1+). To consume the kit, pin this repo as a git submodule at `sg-v2.13.2` and import `src/sg/index.ts`. The full contract — layouts, theme and brand overrides, component inventory, platform matrix, gates and migration notes — is in [INTEGRATION.md](INTEGRATION.md).

- **Agent docs.** [Consumer skill](skills/nsh-solid-glass/SKILL.md) · [llms.txt](llms.txt) · docs site [llms.txt](https://nsh-solid-glass.jixoai.com/llms.txt)

## Links

- [INTEGRATION.md](INTEGRATION.md) — consumer contract
- [Platform matrix](research/platform-matrix-0.10.md)
- [App icon standard: Vitro (macOS squircle Liquid Glass)](docs/ICONS.md)
- [AI parity](research/solid-glass-ai-parity.md) · [Effects](research/reactbits.md) · [Liquid Glass](research/liquid-glass.md)
- [Releases](https://github.com/jixoai/nsh-solid-glass/releases) · [Live demo](https://nsh-solid-glass.jixoai.com/)

## Attribution

MIT © 2026 jixoai — see [LICENSE](LICENSE) and [NOTICE](NOTICE). Theme transcribed from [deeplethe/solid-glass](https://github.com/deeplethe/solid-glass) (MIT); AI components traced from upstream Solid Glass at the pinned commit; effects inspired by [ReactBits](https://www.reactbits.dev/); AI patterns inspired by [shadcn/ui AI Elements](https://ui.shadcn.com/docs/ai-elements); runtime [longbridge/nsh](https://github.com/longbridge/nsh) (Apache-2.0).
