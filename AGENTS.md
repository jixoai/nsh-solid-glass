# nsh-solid-glass · agent rules

A research demo: can the **Solid Glass** shadcn theme be ported to **nsh** (longbridge/nsh) as a native UI, and would it hold up as the visual foundation for a native app?

## Non-negotiables

- **Live native UI only.** Every screen is real nsh TSX rendered by the AppKit/WASM runtime. No screenshots, no HTML islands, no fake controls.
- **One material source.** Colours come from `theme/solid-glass.json` through `token()`; surfaces come from `src/sg/materials.ts`; primitives from `src/sg/ui.tsx`. Do not hard-code hex values in pages.
- **Continuous corners in every component.** Every style object that sets a corner radius (`borderRadius` or any per-corner `borderTopLeftRadius`…) spreads `...corners(r)` from `src/sg/materials.ts` (or pairs the radius with `borderCurve: cornerCurve` in the same object); every class-ish string (`class`, `className`, `*Class` props and variables, template/conditional/multiline included) with a `rounded` utility also carries `corner-squircle`. Do not repeat `borderCurve` beside `...corners()` — the spread already carries it. Put the curve in the component's own style — never rely on a parent's curve. Radius values stay as they are; pills stay pills. Nested radii are concentric: inner radius = outer radius − inset through `concentric(outer, inset)` from `src/sg/motion.ts` (never inline subtraction in `corners(...)`); rounded parts (indicator/thumb/caret/range) derive from their track or stay pills.
- **One motion vocabulary.** Durations and curves come from `MOTION` in `src/sg/motion.ts` (fast 120, base 150, medium 200, slow 240, flow 300, page 240; ease-out / ease-in-out / float quint; PageStack runs at 280 ms); transitions are built with `motion()`, `popupMotion()` or `blurReveal()` — no raw `transitionDuration` / `transitionTimingFunction` / `transitionProperty` literals outside `motion.ts` and `page-transition.tsx`. Upstream alignment: solid-glass's 150ms ease-out colour/shadow + 220ms float-in + 240ms fade; shadcn/tw-animate-css `fade/zoom/slide` 200ms for popups (nsh `popupStartingStyle`/`popupEndingStyle` + `popupMotion()`); SmoothUI's ease-out quint and 200–300ms range. Page switches go through `PageStack` (`sharedBounds`/`sharedTransition` + BlurIn/BlurOut 14px/14pt/280ms, direction alternating).
- **Bilingual by default (en + zh-CN).** Every user-visible string, accessibility label, placeholder and sample-data label goes through `t()` from `nsh/i18n`; copy lives only in `locales/*.en.yml` + `*.zh-CN.yml` with identical key trees and `%{name}` placeholders. No bare visible copy in pages/preview/shell (technical tokens/code snippets allowlisted by `check-i18n.mjs`). Shell labels are passed via `ShellLabels`; `LanguageSwitcher` is exported from `src/sg`.
- **The four Solid Glass rules** (from upstream `solid-glass.css`, MIT):
  1. The finish is at the edge: rim + inner hairline + outer edge + contact + shade. Never a gradient across a face.
  2. Heavy, not airy: neutral grey, the blur softens what is behind without boosting its colour.
  3. Depth is thickness: panel < card < popover; thicker is more opaque.
  4. One state: hovered, selected and held-open wear the same small pane of clear glass.
- **nsh/base is headless.** Parts (track, thumb, indicator, cells) are styled by the page through their part props. A bare `Switch` or `Checkbox` with no part styles is invisible — that is correct, not a bug.
- **Lucide icons only**, through `src/sg/Icon.tsx`. No emoji, no text glyphs standing in for icons.
- **CJK + English copy is fine** (the product is Chinese-first). Keep sentence case, no marketing fog.

## Runtime pin and platform scope

- **Pinned to nsh `0.10.1` (`b799cb0`)**, the published release. `nsh check`, `nsh test` and `nsh build` are the gate; `scripts/check-nsh-release.mjs` reports newer releases so the pin can be re-tested before moving.
- **Platform scope: every nsh platform** — macOS, Windows, Linux/GTK, iOS, Android and web; GPUI and TUI are documented embedding targets, not app packages. The per-platform truth (blur, corners, window chrome, safe areas, fallback) is `research/platform-matrix-0.10.md`; README, the Platform page and the Layout page repeat it. Do not claim a platform is verified unless it was run on this host (today: macOS and web; Windows/Linux/iOS/Android are documented-only).
- **Opaque fallback is mandatory.** Linux/GTK and GPUI draw no backdrop blur; the progressive ramp uses its opaque tint there (Linux/GTK selects it automatically; a GPUI host passes `mode: "fallback"` because it reports its host OS), and every shell surface stays readable in light and dark. Windows and GPUI draw circular corners of the same radius. Never pretend a transparent window or system material exists on a backend that has none.

## Public layer / integration

- The public layer is `src/sg/**` + `theme/solid-glass.json` + `INTEGRATION.md`; `src/sg/index.ts` is the only entry. It exports two layouts on one nav contract: `AppShell` (`src/sg/layout.tsx`, glass rail + full-width TitleBar + status dock) and `NativeShell` (`src/sg/native-shell.tsx`, unified vibrancy chrome, grouped sidebar, collapsing sidebar, phone bottom nav). `src/pages/**`, `src/shell/**`, `src/preview/**`, `App.tsx` and tests are demo-only: never import them as a kit, never lift implementations out of them. `src/shell/AppShell.tsx` and `src/shell/NativeShellDemo.tsx` are demo wrappers only.
- Consumers pin the current tag (`sg-v1.4.0`, Solid Glass AI parity — upstream's own composer, tool steps, ask card, context ring, status glyph, turn status, notices, tag, diff view, panel and questionnaire — plus `PanelTabs`/`TileGrid`, NativeShell `contentMode`/`secondaryNav`/`onAppearanceChange`, accessible semantic tone ink and 26 additional icon names; on top of `sg-v1.3.2` inline brand icon data URI for out-of-app-root submodules, `sg-v1.3.1`, 320px mobile polish and container-query refinements on `sg-v1.3.0` — AI Elements + Effects + Preview home + Motion page + kit polish; `sg-v1.2.2` added the transparent native root + `behindWindow` sidebar material; `sg-v1.2.1` made the brand mark a real SVG through `Image` with one brand per screen; `sg-v1.2.0` added the complete component kit + motion/i18n/icon; `sg-v1.1.1` added native sidebar material; `sg-v1.1.0` introduced the two layouts) as a git submodule and import the barrel through one thin local file; `INTEGRATION.md` is the executable contract for choosing and wiring a layout, theme/brand overrides, the component inventory, the platform/TUI matrix, pins and migration slices. Changing the public surface goes through an OpenSpec change, a PR, an independent review and a new tag.
- **The public layer imports no file assets.** The brand mark is an inline `data:image/svg+xml;base64` URI in `src/sg/assets/icon.ts`, generated from the canonical `assets/icon.svg` (`node scripts/gen-icon-data.mjs`); `scripts/check-icon.mjs` decodes it against `assets/icon.svg` byte for byte and rejects any `.svg`/`.png` import in `src/sg/**` TS/TSX. This lets a consumer keep the submodule outside the app root (app root `web/`, submodule `third_party/nsh-solid-glass`) without nsh failing with “is outside the app's directory” (issue #46).

## AI Elements, effects and Components Preview

- **Components Preview is the home page** (`preview`, first Start item; Overview stays deep-linkable). It is a live catalog: searchable grouped rail, variant/state pickers, light/dark toggle, en/zh-CN copy, `?entry`/`?variant`/`?state`/`?theme` deep links, and one real specimen per entry. Do not replace it with static mocks. The catalog lives in `src/preview/manifest.ts` (`covers: [...]`), renderers in `src/preview/specimens/*.tsx`, assembled in `src/preview/registry.tsx`; new public components must be added there and to `INTEGRATION.md` and named in a test (`check-kit-coverage.mjs` enforces all three).
- **Motion page (`?page=motion`)**: the motion vocabulary and the four motion pieces (`NumberFlow`, `BlurReveal`, `FluidHighlight`, `MorphSwitch`) live under **Primitives** as their own page, not inside Component Kit. `GlassProgress` steps animate by default (`scaleX` from the left on a full-width indicator); `ToastViewport` supports `topLeft/topCenter/topRight/bottomLeft/bottomCenter/bottomRight/leftCenter/rightCenter`, and the kit/Preview demos expose the placement controls. The shells show **Solid Glass v1.4.0** (from `src/sg/version.ts`) beside the nsh runtime version.
- **AI Elements (`src/sg/kit/ai.tsx` + `src/sg/kit/solid-ai.tsx`)** are native Solid Glass implementations. `solid-ai.tsx` is traced from upstream solid-glass's own agent set at the pinned commit — `Composer` family, `StepGroup`/`StepList`/`StepRow`/`OutputBlock`, `DiffView`/`DiffStats`, `AskCard`, `ContextRing`, `StatusGlyph`/`RollingNumber`/`TurnStatus`, `TaskNotice`/`DotLoader`, `Tag`, `AgentPanel`/`PanelRow` (upstream `Panel`), `Questionnaire` family; `ai.tsx` holds the transcript base (`Bubble`/`Message`/`MessageScroller`/`Attachment`/`InputGroup`/`CodeBlock`/`Trace`/`Marker`) and the shadcn-style patterns (`Reasoning`, `Tool`, `ChainOfThought`, `Plan`, `Task`, `Queue`, `Sources`, `InlineCitation`, `Context`, `Confirmation`, `ModelSelector`, `Checkpoint`, `Suggestion`, `StackTrace`, `Subagent`, `Terminal`, `TestResults`, `FileTree`, `PromptInput`, `Chat`). Copy is prop-driven (pages pass `t()`); no i18n import in the kit. The upstream→native matrix and gaps are `research/solid-glass-ai-parity.md`; `check-ai-parity.mjs` pins the metrics. Live demo: `?page=ai` (`src/pages/AI.tsx`).
- **Effects (`src/sg/kit/effects.tsx`)** — `Aurora` (WGSL Shader over Canvas 2D/opaque fallback), `Particles`, `BorderBeam` (Canvas 2D), `CountUp`, `BlurText`, `SpotlightCard` (native), inspired by ReactBits (MIT + Commons Clause, native rewrite, no copied source). Reduced motion honors static frames; timers/rAF cleanup on unmount. Live demo: `?page=effects`. Attribution + fallback matrix in `research/reactbits.md`.

## Window shell

- `nsh.json` `"window"` is the launch size/constraints, the hidden title bar and the transparent window: `title`, `defaultSize` 1440×900, `minSize` 760×560, `titleBar: { style: "hidden", height: 44 }`, `transparent: true`. The transparent window is what lets Windows 11 draw the system blur (`windows={{ backdrop }}`) and the macOS sidebar material show the desktop (`behindWindow`). Layout roots are transparent on native glass; the content column carries `background`, so pages stay readable. The app host is invisible; the app's own windows carry this. Unknown keys fail `nsh build` — test every change.
- `src/shell/AppShell.tsx` is the demo wrapper around the public glass `AppShell`: it draws the top row with the native `nsh/base` `TitleBar` spanning the full window width; it handles drag, double-click, system-control padding (traffic lights left, caption buttons right, full screen) and keeps interactive children clickable. Use `nsh/desktop` `titleBar()` only for readouts or manual insets outside the bar; do not hand-roll `windowDrag`.
- `NativeShell` draws two adjacent `nsh/base` `TitleBar` panes: a sidebar-vibrancy band (owned by the sidebar, so the runtime reserves `titleBar().left` for traffic lights) and a content toolbar band that ends at the window's right edge (reserving `titleBar().right` caption buttons on Windows/GTK). Collapsing removes the sidebar and the toolbar pane carries the 31 pt toggle after the traffic-light inset. Windows moves first-level nav to a horizontal strip and keeps `titleBar().right` clear. Do not draw fake traffic lights on Windows/Linux/web.
- Off the desktops `titleBar()` is all zeros: the app bar is `APP_BAR_HEIGHT + safeAreaInsets().top`, and content is padded by `safeAreaInsets()` / `env(safe-area-inset-*)`. The glass shell collapses its rail to icons (narrower than 960 pt) or a drawer (below 600 pt or a compact size class); `NativeShell` hides the sidebar when collapsed, keeps a drawer below 760 pt, and moves to a bottom bar with 4 items + More on phones. Only the content region scrolls; the primary path to every page stays reachable.
- System material is applied per view where the backend has it (`macos={{ backdrop }}`, `windows={{ backdrop }}`, `ios={{ backdropMaterial }}`); the layout roots are transparent on native glass while the content column paints opaque `background` (NativeShell backs its light lifted fill with `token("background")`), so the desktop shows through the sidebar material and light/dark pages remain readable. In both public layouts the left sidebar/rail (with NativeShell's top band and either layout's drawer) is the native material alone on macOS/Windows/iOS — no app `backgroundColor` over it (`systemGlassAvailable(platform.os)`, overridable with `nativeGlass={false}` for GPUI/embeds); docked macOS rail/sidebar and the sidebar band use `behindWindow`, a drawer over the page uses `withinWindow`; iOS pairs `backdropMaterial` with a positive `backdropFilter` blur radius (AppShell's own full-width TitleBar is above, not part of, the rail). On Windows that blur needs Windows 11 and `"window": { "transparent": true }` (the demo sets it; an opaque window draws none). The token fill + `backdropFilter: BLUR.pane` are the fallback only on web/Linux/Android and in a terminal. Toolbar and phone-nav fills are unchanged. Content scrolling under the glass shell's dock uses `src/sg/progressive-blur.tsx`; `NativeShell` puts the same ramp above its phone bottom bar (native masked ramps on iOS/macOS, CSS on web/Windows, opaque fallback on Linux and in a GPUI host that passes it).

## Runtime facts

- nsh 0.10.1 `nsh/base` declares 85 component exports — 80 const JSX components, 4 function JSX components (Dialog, Input, NavPage, NavStack) and the `AlertDialog` module, including Accordion, Slider, NumberInput, Toggle, Toolbar, Select, Tree and RichEditor. The generated `.nsh/types/nsh/base.d.ts` is the reference; `nsh build` is the authority: if an import is missing, the component is not in this runtime — use what exists and note the gap on the page.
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

- `node scripts/check-corners.mjs` scans tracked `src/**/*.ts(x)`: a `borderRadius` or per-corner `borderTopLeftRadius`… in a style object that neither spreads `...corners()` nor carries `borderCurve`/`cornerCurve` at that object's top level fails with `file:line`; so does a class literal at `class`, `className`, a `*Class` prop or a `*Class` variable carrying a `rounded` utility without `corner-squircle` (template literals, conditional expressions and props split over lines included). It also enforces concentric corners: inline arithmetic inside `corners(...)` fails (use `concentric(outer, inset)`), and a rounded part (`indicatorStyle`/`thumbStyle`/`caretStyle`/`rangeStyle`) in pages/kit with a raw literal radius must derive from its track or be a pill (999). Comments and prose are not styles. CI runs it; `--self-test` proves the probes.

## Quantified gates

- `scripts/check-icon.mjs`: `assets/icon-macos.png` and `assets/icon.png` are 1024×1024 8-bit RGBA PNGs; the macOS opaque artwork bbox is 824×824 at 100±2 pt inset; `nsh.json` `icon` maps every platform to an existing PNG; `src/sg/**` imports no file assets and `GlassMark`'s inline data URI decodes byte-identical to `assets/icon.svg` (`gen-icon-data.mjs --check`).
- `scripts/gen-lucide.mjs --check`: fetches the pinned `lucide-static@1.61.0` tarball (SHA-256 verified), regenerates the icon table in memory and fails if `src/sg/lucide.ts` drifts; CI runs it.
- `scripts/check-motion.mjs`: raw transition literals only in `motion.ts`/`page-transition.tsx`; `motion(N)` uses shared durations; both layouts render `PageStack` + `renderPage`; page transition keeps `sharedBounds`, `sharedTransition`, 14pt blur/travel, 280ms, `nextDirection`; controls/kit/pages carry motion where states change and popup surfaces pair starting/ending styles.
- `scripts/check-i18n.mjs`: en/zh-CN key + placeholder parity; no bare JSX text or visible-prop strings in pages/preview/shell/App; literal `t("key")` keys exist in both locales.
- `scripts/check-kit-coverage.mjs`: every public component export resolved from the `src/sg/index.ts` barrel must appear in `src/preview/manifest.ts` `covers: [...]`, `INTEGRATION.md` and at least one test file; non-component helpers need the explicit allowlist; self-test proves missing catalog/docs/test cases fail.
- `scripts/check-ai-parity.mjs`: the upstream Solid Glass AI radii, paddings, gaps, type sizes, variants and exports stay at the values in `research/solid-glass-ai-parity.md` (110 probes; `--self-test` fires each one); no hex and no React import in the AI kit or page.
- `scripts/check-contrast.mjs`: semantic tone ink (`success`/`warning`/`destructive`) and destructive actions clear WCAG AA 4.5:1 in light/dark on background/card/panel surfaces, and source recipes still call `toneInk()`; `--self-test` probes every red path.
- `scripts/check-version.mjs`: `src/sg/version.ts` `SG_VERSION` / `SG_RELEASE` / releases URL are consistent, `nsh.json` version equals `SG_VERSION`, the barrel exports `./version` and both shells render `brand.version`; self-test proves each check fires.
- `scripts/check-kit-contracts.mjs`: GlassProgress steps with a full-width `scaleX` transform and `transform` motion; ToastViewport maps left/right in both prefix (`leftCenter`/`rightCenter`) and suffix (`topLeft`/`bottomRight`) forms; FluidHighlight keeps equal explicit 3 pt padding on four sides; the Collections DataTable header cell sets `color: token("muted-foreground")`; self-test proves each rule fires.
- Each supports `--self-test`; CI runs all of them with neutrality, corners, upstream pin.

## Build gate

```sh
~/.local/bin/nsh build          # must pass
~/.local/bin/nsh run --target web --port 8791
~/.local/bin/nsh run --target macos --window-size 1440x900
node scripts/check-neutrality.mjs
node scripts/check-corners.mjs
node scripts/check-icon.mjs
node scripts/check-motion.mjs
node scripts/check-i18n.mjs
node scripts/check-kit-coverage.mjs
node scripts/check-ai-parity.mjs
node scripts/check-contrast.mjs
node scripts/check-version.mjs
node scripts/check-kit-contracts.mjs
```

## Ownership

- `src/sg/**`, `src/shell/**`, `src/pages/registry.ts`, `theme/**` — shared; do not edit unless the task explicitly says so.
- Each page owns its own file. Keep imports honest; no unused components.
