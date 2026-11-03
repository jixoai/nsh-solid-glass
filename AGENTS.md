# nsh-solid-glass · agent rules

A research demo: can the **Solid Glass** shadcn theme be ported to **nsh** (longbridge/nsh) as a native UI, and would it hold up as the visual foundation for a Center rewrite?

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

- **Pinned to nsh `main` `4e95ae5`** (source build). The published 0.3.0 release asset lacks many components; `scripts/check-nsh-release.mjs` reports when a release catches up, then re-verify with `nsh build` + `nsh check`.
- **Platform scope: macOS, Windows, web.** Do not design iOS/Android/Linux/GPUI fallbacks.

## Runtime facts

- The installed CLI may be the 0.3.0 prebuilt runtime. Its `nsh/base` exports only a subset (Button, Checkbox, Collapsible, ContextMenu, DataTable, DiffView, DockArea, Editor, Menu, Popover, Progress, Radio, ResizablePanel, Sheet, Switch, Tab, Table, Tabs, TextView, Toast, Tooltip, AlertDialog, ...). `nsh build` is the authority: if an import is missing, the component is not in this runtime — use what exists and note the gap on the page.
- Style props are CSS-shaped. `backdropFilter`, multi-layer `boxShadow` (including `inset`), `backgroundImage` gradients, `filter`, `maskImage`, `translate`, `transition*` all work. Multi-layer `background-image` is not supported: stack Views.
- `radial-gradient` sizes: use a simple form (`radial-gradient(60rem 40rem at 10% 0%, …)`). The parser rejects some corner/negative-position forms.
- `Each of={array}` takes an array, not an accessor. `If when={boolean}`.
- Transitions animate colours, opacity, shadows and transforms; backdrop filters and gradients change at once.

## Build gate

```sh
~/.local/bin/nsh build          # must pass
~/.local/bin/nsh run --target web --port 8791
~/.local/bin/nsh run --target macos --window-size 1440x900
```

## Ownership

- `src/sg/**`, `src/shell/**`, `src/pages/registry.ts`, `theme/**` — shared; do not edit unless the task explicitly says so.
- Each page owns its own file. Keep imports honest; no unused components.
