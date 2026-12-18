# ComponentsPreview

An independent inspector for the nsh/base components this demo uses. It is not a
port of an internal reference kit's preview: the structure (manifest →
renderer registry → panel) is borrowed, while every token, material and
component comes from this repository.

## Files

| File | Role |
| --- | --- |
| `manifest.ts` | Typed inventory: id, name, category, tags, variants, declared states, per-state support, source and rendering notes. Data only. |
| `helpers.ts` | Pure search, grouping, selection resolution and safe fallbacks. No nsh imports. |
| `registry.tsx` | One live renderer per entry. Real `nsh/base` controls dressed with `src/sg/materials.ts`; Badge and Textarea use the runtime-equivalent composition the manifest documents. |
| `ComponentsPreviewPanel.tsx` | The embeddable panel: searchable entry rail, variant/state pickers, light/dark toggle, live bay, metadata readout. Responsive by its own measured width. |
| `App.tsx` | Standalone mount. It is also why `nsh test src/preview` treats the directory as an app root (the CLI requires an `App.tsx` there). |
| `*.test.ts` | Manifest contract and helper tests under `nsh test`. |

## Dependency direction

```
theme/solid-glass.json
        │ token()
        ▼
src/sg/materials.ts ──► src/sg/ui.tsx ──► src/sg/Icon.tsx
        │                                  │
        └──────────────┬───────────────────┘
                       ▼
                 src/preview/**            (manifest, helpers, registry, panel)
                       │
                       ▼
        src/pages/ComponentsPreview.tsx    (thin page wrapper)
                       │
                       ▼
              src/pages/registry.ts        (the one route entry that imports preview)
```

- `src/preview/**` may read production primitives and materials. It must not be
  read by them.
- `src/sg/**` and `src/shell/**` MUST NOT import `src/preview/**`.
- The only production edge is the page registry: `src/pages/registry.ts` imports
  `src/pages/ComponentsPreview.tsx`, which imports the panel. The panel itself
  does not import the registry, the shell, any page or any external kit file.
- No external kit paths, tokens, manifest or generator are imported.

Boundary check (run from the repository root). The first command must print
nothing; the second must list only `nsh`, `nsh/base`, `nsh/test`, `src/sg` and
local preview imports:

```sh
grep -rn "preview" src/sg src/shell
grep -rn "^import .* from" src/preview --include='*.ts' --include='*.tsx' --exclude-dir=.nsh
```

## Routes and scenarios

- Navigation: Reference → Components Preview.
- Web entry: `?page=preview` (and `#preview`) through the initial-route logic in
  `src/pages/registry.ts`.
- Native entry: `NSH_SG_PAGE=preview`, as used by `scripts/capture-macos.sh`.
  The web runtime has no `process.env`, so the environment variable is not a web
  mechanism; use the query there.
- Web scenario: `?page=preview&entry=Switch&variant=on&state=focus&theme=light`.
  Unknown `entry` / `variant` / `state` values fall back safely; a valid but
  unsupported state stays selected so the panel can explain why it is not rendered.
  `theme` only accepts `light` or `dark`.

## Tests

```sh
~/.local/bin/nsh test src/preview
```

The tests read the same manifest and helpers the panel uses. They pin unique ids,
at least one variant and state per entry, the full support matrix, non-empty
explanations for every unsupported state, the runtime-gap notes, the registry
inventory, search/grouping, and the negative fallbacks (unknown ids, empty
inventory, no search match).
