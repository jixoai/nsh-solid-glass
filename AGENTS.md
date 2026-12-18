# nsh-solid-glass · agent rules

A research demo: can the **Solid Glass** shadcn theme be ported to **nsh** (longbridge/nsh) as a native UI, and would it hold up as the visual foundation for a native app?

## Non-negotiables

- **Live native UI only.** Every screen is real nsh TSX rendered by the AppKit/WASM runtime. No screenshots, no HTML islands, no fake controls.
- **One material source.** Colours come from `theme/solid-glass.json` through `token()`; surfaces come from `src/sg/materials.ts`; primitives from `src/sg/ui.tsx`. Do not hard-code hex values in pages.
- **Continuous corners in every component.** Every style object that sets a corner radius (`borderRadius` or any per-corner `borderTopLeftRadius`…) spreads `...corners(r)` from `src/sg/materials.ts` (or pairs the radius with `borderCurve: cornerCurve` in the same object); every class-ish string (`class`, `className`, `*Class` props and variables, template/conditional/multiline included) with a `rounded` utility also carries `corner-squircle`. Do not repeat `borderCurve` beside `...corners()` — the spread already carries it. Put the curve in the component's own style — never rely on a parent's curve. Radius values stay as they are; pills stay pills.
- **The four Solid Glass rules** (from upstream `solid-glass.css`, MIT):
  1. The finish is at the edge: rim + inner hairline + outer edge + contact + shade. Never a gradient across a face.
  2. Heavy, not airy: neutral grey, the blur softens what is behind without boosting its colour.
  3. Depth is thickness: panel < card < popover; thicker is more opaque.
  4. One state: hovered, selected and held-open wear the same small pane of clear glass.
- **nsh/base is headless.** Parts (track, thumb, indicator, cells) are styled by the page through their part props. A bare `Switch` or `Checkbox` with no part styles is invisible — that is correct, not a bug.
- **Lucide icons only**, through `src/sg/Icon.tsx`. No emoji, no text glyphs standing in for icons.
- **CJK + English copy is fine** (the product is Chinese-first). Keep sentence case, no marketing fog.

## Runtime pin and platform scope

- **Pinned to nsh `0.10.0` (`138a434`)**, the published release. `nsh check`, `nsh test` and `nsh build` are the gate; `scripts/check-nsh-release.mjs` reports newer releases so the pin can be re-tested before moving.
- **Platform scope: every nsh platform** — macOS, Windows, Linux/GTK, iOS, Android and web; GPUI and TUI are documented embedding targets, not app packages. The per-platform truth (blur, corners, window chrome, safe areas, fallback) is `research/platform-matrix-0.10.md`; README, the Platform page and the Layout page repeat it. Do not claim a platform is verified unless it was run on this host (today: macOS and web; Windows/Linux/iOS/Android are documented-only).
- **Opaque fallback is mandatory.** Linux/GTK and GPUI draw no backdrop blur; the progressive ramp uses its opaque tint there (Linux/GTK selects it automatically; a GPUI host passes `mode: "fallback"` because it reports its host OS), and every shell surface stays readable in light and dark. Windows and GPUI draw circular corners of the same radius. Never pretend a transparent window or system material exists on a backend that has none.

## Public layer / integration

- The public layer is `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` is the only entry. It exports two layouts on one nav contract: `AppShell` (`src/sg/layout.tsx`, glass rail + full-width TitleBar + status dock) and `NativeShell` (`src/sg/native-shell.tsx`, unified vibrancy chrome, grouped sidebar, collapsing sidebar, phone bottom nav). `src/pages/**`, `src/shell/**`, `src/preview/**`, `App.tsx` and tests are demo-only: never import them as a kit, never lift implementations out of them. `src/shell/AppShell.tsx` and `src/shell/NativeShellDemo.tsx` are demo wrappers only.
- Consumers pin the current tag (`sg-v1.1.1`, the native sidebar material; `sg-v1.1.0` introduced the two layouts) as a git submodule and import the barrel through one thin local file; `INTEGRATION.md` is the executable contract for choosing and wiring a layout, theme/brand overrides, the component inventory, the platform/TUI matrix, pins and migration slices. Changing the public surface goes through an OpenSpec change, a PR, an independent review and a new tag.

## Window shell

- `nsh.json` `"window"` is the launch size/constraints, the hidden title bar and the transparent window: `title`, `defaultSize` 1440×900, `minSize` 760×560, `titleBar: { style: "hidden", height: 44 }`, `transparent: true`. The transparent window is what lets Windows 11 draw the system blur (`windows={{ backdrop }}`); on macOS the layouts look unchanged because every layout root paints opaque content. The app host is invisible; the app's own windows carry this. Unknown keys fail `nsh build` — test every change.
- `src/shell/AppShell.tsx` is the demo wrapper around the public glass `AppShell`: it draws the top row with the native `nsh/base` `TitleBar` spanning the full window width; it handles drag, double-click, system-control padding (traffic lights left, caption buttons right, full screen) and keeps interactive children clickable. Use `nsh/desktop` `titleBar()` only for readouts or manual insets outside the bar; do not hand-roll `windowDrag`.
- `NativeShell` draws two adjacent `nsh/base` `TitleBar` panes: a sidebar-vibrancy band (owned by the sidebar, so the runtime reserves `titleBar().left` for traffic lights) and a content toolbar band that ends at the window's right edge (reserving `titleBar().right` caption buttons on Windows/GTK). Collapsing removes the sidebar and the toolbar pane carries the 31 pt toggle after the traffic-light inset. Windows moves first-level nav to a horizontal strip and keeps `titleBar().right` clear. Do not draw fake traffic lights on Windows/Linux/web.
- Off the desktops `titleBar()` is all zeros: the app bar is `APP_BAR_HEIGHT + safeAreaInsets().top`, and content is padded by `safeAreaInsets()` / `env(safe-area-inset-*)`. The glass shell collapses its rail to icons (narrower than 960 pt) or a drawer (below 600 pt or a compact size class); `NativeShell` hides the sidebar when collapsed, keeps a drawer below 760 pt, and moves to a bottom bar with 4 items + More on phones. Only the content region scrolls; the primary path to every page stays reachable.
- System material is applied per view where the backend has it (`macos={{ backdrop }}`, `windows={{ backdrop }}`, `ios={{ backdropMaterial }}`); the layout roots paint opaque content (a transparent `nsh.json` window shows no desktop through them) and every page keeps Solid Glass surfaces, so light/dark remain readable. In both public layouts the left sidebar/rail (with its title band and drawer) is the native material alone on macOS/Windows/iOS — no app `backgroundColor` or `backdropFilter` over it (`systemGlassAvailable(platform.os)`); on Windows that blur needs Windows 11 and `"window": { "transparent": true }` (the demo sets it; an opaque window draws none). The token fill + `backdropFilter: BLUR.pane` are the fallback only on web/Linux/Android and in a terminal (a GPUI embed reports its host OS, the same OS-based boundary as `nativeMode()`). Toolbar and phone-nav fills are unchanged. Content scrolling under the glass shell's dock uses `src/sg/progressive-blur.tsx`; `NativeShell` puts the same ramp above its phone bottom bar (native masked ramps on iOS/macOS, CSS on web/Windows, opaque fallback on Linux and in a GPUI host that passes it).

## Runtime facts

- nsh 0.10.0 `nsh/base` declares 85 component exports — 80 const JSX components, 4 function JSX components (Dialog, Input, NavPage, NavStack) and the `AlertDialog` module, including Accordion, Slider, NumberInput, Toggle, Toolbar, Select, Tree and RichEditor. The generated `.nsh/types/nsh/base.d.ts` is the reference; `nsh build` is the authority: if an import is missing, the component is not in this runtime — use what exists and note the gap on the page.
- Style props are CSS-shaped. `backdropFilter`, multi-layer `boxShadow` (including `inset`), `backgroundImage` gradients, `filter`, `maskImage`, `translate`, `transition*` all work. Multi-layer `background-image` is not supported: stack Views.
- **Masked backdrop blur is native.** A `backdropFilter` with a `maskImage` draws the blur alone, at its exact radius, on iOS and macOS (no system-material tint); web and Windows draw the same stack as CSS; Android uses a system material and approximates the radius. Linux/GTK draws no backdrop, and GPUI draws neither backdrop nor `maskImage` — use the `mode: "fallback"`/`fallbackRows` opaque tint in `src/sg/progressive-blur.tsx` there.
- **Continuous corners are native.** `borderCurve: "continuous"` (exported as `cornerCurve` from `src/sg/materials.ts`) draws superellipse corners on iOS, Android, macOS, Linux and Chromium web; Windows and GPUI draw circular corners of the same radius. A pill (`R.pill`) stays a pill. `corners(radius)` is the app-wide default: materials, the shell, every page and every part style spreads it; Tailwind rounded classes pair with `corner-squircle`. On web, nsh draws the superellipse only when `radius × 1.528 <= min(width, height) / 2`; pills and views constrained by that rule fall back to circular, and a clip over `backdrop-filter`ed children keeps its circular shape (`nsh-curve-clip`). Set the curve everywhere, but do not claim every web view is visibly superelliptical. `node scripts/check-corners.mjs` enforces both (CI).
- `radial-gradient` sizes: use a simple form (`radial-gradient(60rem 40rem at 10% 0%, …)`). The parser rejects some corner/negative-position forms.
- `Each of={array}` takes an array, not an accessor. `If when={boolean}`.
- Transitions animate colours, opacity, shadows and transforms; backdrop filters and gradients change at once.

## Upstream theme pin

- `theme/solid-glass.json` is transcribed from `deeplethe/solid-glass` at the commit in `theme/solid-glass.lock.json`; the lock also records the CSS blob SHA, SHA-256, bytes, lines and license.
- Gate: `node scripts/check-upstream-pin.mjs --check` (network) or `--local` (offline sanity).
- Update flow: `--check` → inspect the token diff → `--update <ref>` → reconcile `theme/**` by hand (resolve `var()`, record rounding/omissions in the lock) → `nsh check`/`nsh test`/`nsh build` → commit the lock and theme together.

## Neutrality gate

- `node scripts/check-neutrality.mjs` scans every tracked path and text file for prior-product and private-kit identifiers (brand, kit name, private hosts, app id, legacy page ids) and exits non-zero on a hit; CI runs it. New copy, sample data and docs stay neutral: fictional names, reserved `.test` hosts, no private links.

## Corner gate

- `node scripts/check-corners.mjs` scans tracked `src/**/*.ts(x)`: a `borderRadius` or per-corner `borderTopLeftRadius`… in a style object that neither spreads `...corners()` nor carries `borderCurve`/`cornerCurve` at that object's top level fails with `file:line`; so does a class literal at `class`, `className`, a `*Class` prop or a `*Class` variable carrying a `rounded` utility without `corner-squircle` (template literals, conditional expressions and props split over lines included). Comments and prose are not styles: a comment mentioning `borderCurve`, a nested object's curve or a conditional branch does not count. CI runs it; `--self-test` proves the probes. New rounded styles go through `corners(r)`; never repeat `borderCurve` beside it.

## Build gate

```sh
~/.local/bin/nsh build          # must pass
~/.local/bin/nsh run --target web --port 8791
~/.local/bin/nsh run --target macos --window-size 1440x900
node scripts/check-neutrality.mjs
node scripts/check-corners.mjs
```

## Ownership

- `src/sg/**`, `src/shell/**`, `src/pages/registry.ts`, `theme/**` — shared; do not edit unless the task explicitly says so.
- Each page owns its own file. Keep imports honest; no unused components.
