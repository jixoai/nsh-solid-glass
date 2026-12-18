# nsh-solid-glass · agent rules

A research demo: can the **Solid Glass** shadcn theme be ported to **nsh** (longbridge/nsh) as a native UI, and would it hold up as the visual foundation for a native app?

## Non-negotiables

- **Live native UI only.** Every screen is real nsh TSX rendered by the AppKit/WASM runtime. No screenshots, no HTML islands, no fake controls.
- **One material source.** Colours come from `theme/solid-glass.json` through `token()`; surfaces come from `src/sg/materials.ts`; primitives from `src/sg/ui.tsx`. Do not hard-code hex values in pages.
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
- **Platform scope: macOS, Windows, web.** iOS/Android/Linux/GPUI are out of scope; the progressive blur still states its opaque fallback there explicitly — do not pretend a backdrop blur works on Linux/GTK or GPUI.

## Runtime facts

- nsh 0.10.0 `nsh/base` declares 85 component exports — 80 const JSX components, 4 function JSX components (Dialog, Input, NavPage, NavStack) and the `AlertDialog` module, including Accordion, Slider, NumberInput, Toggle, Toolbar, Select, Tree and RichEditor. The generated `.nsh/types/nsh/base.d.ts` is the reference; `nsh build` is the authority: if an import is missing, the component is not in this runtime — use what exists and note the gap on the page.
- Style props are CSS-shaped. `backdropFilter`, multi-layer `boxShadow` (including `inset`), `backgroundImage` gradients, `filter`, `maskImage`, `translate`, `transition*` all work. Multi-layer `background-image` is not supported: stack Views.
- **Masked backdrop blur is native.** A `backdropFilter` with a `maskImage` draws the blur alone, at its exact radius, on iOS and macOS (no system-material tint); web and Windows draw the same stack as CSS; Android uses a system material and approximates the radius. Linux/GTK draws no backdrop, and GPUI draws neither backdrop nor `maskImage` — use the `mode: "fallback"`/`fallbackRows` opaque tint in `src/sg/progressive-blur.tsx` there.
- **Continuous corners are native.** `borderCurve: "continuous"` (exported as `cornerCurve` from `src/sg/materials.ts`) draws superellipse corners on iOS, Android, macOS, Linux and Chromium web; Windows and GPUI draw circular corners of the same radius. A pill (`R.pill`) stays a pill.
- `radial-gradient` sizes: use a simple form (`radial-gradient(60rem 40rem at 10% 0%, …)`). The parser rejects some corner/negative-position forms.
- `Each of={array}` takes an array, not an accessor. `If when={boolean}`.
- Transitions animate colours, opacity, shadows and transforms; backdrop filters and gradients change at once.

## Upstream theme pin

- `theme/solid-glass.json` is transcribed from `deeplethe/solid-glass` at the commit in `theme/solid-glass.lock.json`; the lock also records the CSS blob SHA, SHA-256, bytes, lines and license.
- Gate: `node scripts/check-upstream-pin.mjs --check` (network) or `--local` (offline sanity).
- Update flow: `--check` → inspect the token diff → `--update <ref>` → reconcile `theme/**` by hand (resolve `var()`, record rounding/omissions in the lock) → `nsh check`/`nsh test`/`nsh build` → commit the lock and theme together.

## Neutrality gate

- `node scripts/check-neutrality.mjs` scans every tracked path and text file for prior-product and private-kit identifiers (brand, kit name, private hosts, app id, legacy page ids) and exits non-zero on a hit; CI runs it. New copy, sample data and docs stay neutral: fictional names, reserved `.test` hosts, no private links.

## Build gate

```sh
~/.local/bin/nsh build          # must pass
~/.local/bin/nsh run --target web --port 8791
~/.local/bin/nsh run --target macos --window-size 1440x900
```

## Ownership

- `src/sg/**`, `src/shell/**`, `src/pages/registry.ts`, `theme/**` — shared; do not edit unless the task explicitly says so.
- Each page owns its own file. Keep imports honest; no unused components.
