# ComponentsPreview

The live catalog and the demo's home page. It is not a port of an internal
reference kit's preview: the structure (manifest → renderer registry → panel)
is borrowed, while every token, material and component comes from this
repository.

## What it covers

Every public component in `src/sg`: the kit (`base`, `navigation`, `overlays`,
`motion-extras`, `ai`, `solid-ai`, `effects`, `hud`, `grid`, `liquid`, `date`, `color`, `pickers`,
`carousel`, `data`, `toolbar`, `layout-parts`, `layout`, `editors`, `consumer` — including the
Batch 1 families Calendar/DatePicker/TimeField, the color picker family, EmojiPicker,
Carousel, DataTable, Tree, Scrollbar, Toolbar/MenuBar/MenuButton/Submenu, AspectRatio
and Drawer, and the Batch 2 editors (`Editor`, `RichEditor`, `TextView`) and layout
wrappers (`SplitView`, `DockArea`, `NavStack`/`NavPage`, `TitleBar`, the accordion
parts, `Menu`, `MenuSectionHeading`) and the consumer components (`Item`/`ItemGroup`/`ItemSeparator`,
`Listbox`, `Status`, `PasswordInput`, `PageHeader`, the InputGroup inline form), `GradientText` — the normalized controls (`Glass*` and their plain aliases), the UI
primitives, `Icon`, the progressive ramp (its `edge-fade` variant demonstrates the `EdgeFade` mask; the `edge-fade` shell variants and the `ProgressiveBlur` page show `edgeFade`), the brand mark, the language switcher,
the three public layouts (`AppShell` = Glass Shell, `NativeShell` = Native Vibrancy,
`UnifiedShell` = Unified Toolbar; one shared contract over `src/sg/shell-core.tsx`; each
entry also offers `brand-logo` and `brand-none` variants next to the default full brand
block, showing the additive `brandMode` prop), the compact native-material
`SmallWindow` (top/bottom/whole variants, AI Live specimen), the AI Chat View
(`AIChatView` / `AIChatProvider` over the headless `createAIChat` controller, virtualized transcript, default attachment thumbnails, IME composition gating in the default composer, and the second view `AIChatCommandView` — single-line command row + bounded latest-exchange result pane on the same controller; `DecisionCard` variants `default`/`sensitive`/`deadline`/`batch` for the server-owned decision-card protocol; `ModelSelector` variants `default`/`slots`/`custom` for the popup slots, `renderOption` and controlled open; `MessageScroller` variants `default`/`virtual` for the raw viewport and the virtualized `nsh` List body) and
`PageStack`, plus the public `PreviewPanel` over a host-owned private mini catalog shown in `specimens/preview.tsx`. The catalog has 140 entries covering 281 public component exports:
shell & brand first in the rail, then actions, selection, forms, display,
feedback, navigation, overlays, motion, effects, AI elements, primitives and HUD. The **effects** and **ai**
groups render the ReactBits-inspired effects and the shadcn AI Elements patterns
from `specimens/effects.tsx` and `specimens/ai.tsx`; the **hud** group renders the
voice waveform, live transcript, default-deny inline confirm and the 60-tick RingMeter dial from
`specimens/hud.tsx`. The Waveform `error` state is the real `state="error"` waveform;
`loading`/`disabled` are refused with en/zh-CN reasons (LiveTranscript refuses loading too, since its
`partial` variant shows the busy state).

Each entry renders one real specimen, not a screenshot. Family entries list
their parts in `covers` (Card covers CardHeader…Footers; Table covers
TableHeader…TableCaption), and the panel shows every covered export name. A
variant picker, a seven-state support matrix, a light/dark switch, search,
`?entry`/`?variant`/`?state`/`?theme` deep links and the panel's own measured
narrow layout make a reviewed scenario reproducible.

## Files

| File | Role |
| --- | --- |
| `manifest.ts` | Typed inventory: id, name, category, tags, `covers`, variants, declared states, per-state support, source and rendering notes. Data only. |
| `helpers.ts` | Pure search, grouping, selection resolution and safe fallbacks. No nsh imports. |
| `registry.tsx` | The lazy specimen registry: `PREVIEW_RENDERER_GROUPS` maps each of the 17 `specimens/*` modules (actions, selection, forms, display, feedback, navigation, overlays, motion, effects, liquid, ai, shell, families, editors, batch2, hud, preview) to its entry ids and a literal dynamic `import()` loader; `previewRenderers`/`rendererFor` stay synchronous with one stable lazy renderer per entry that shows the Solid Glass loading pane until its group resolves, then calls the real specimen; `preloadSpecimen(entryId)`/`preloadSpecimenGroup(name)` start a group on intent. `src/lazy.tsx` holds the shared resource and loading pane; `previewRenderers` must not statically import a specimen module other than `specimens/shared` types (`check-lazy-loading.mjs` enforces it; `manifest.test.ts` checks the group table against the manifest and each specimen module's renderer map). |
| `specimens/` | The renderers: actions, selection, forms, display, feedback, navigation, overlays, motion, effects, ai, hud, families, liquid, primitives/shell. Every colour is a `token()`, every surface a material, every radius `corners()`. Consumer components live in their category files (`Item`/`Status` in `display.tsx`, `Listbox` in `selection.tsx`, `PasswordInput` in `forms.tsx`, `PageHeader` in `navigation.tsx`, `MenuSectionHeading` in `batch2.tsx`, the InputGroup inline form in `ai.tsx`). |
| `ComponentsPreviewPanel.tsx` | The demo's thin consumer of the public `PreviewPanel` (`src/sg/preview/`): it adapts `PREVIEW_ENTRIES`, `previewRenderers`, categories and `t()` copy into the panel's props. The fused layout lives in the public component. |
| `specimens/preview.tsx` | The `PreviewPanel` specimen: a fictional two-entry private catalog (`RevenueCard`, `RecentActivity`) rendered by the public panel, with `state=empty` showing an empty catalog. |
| `App.tsx` | Standalone mount. It is also why `nsh test src/preview` treats the directory as an app root (the CLI requires an `App.tsx` there). |
| `*.test.ts(x)` | Manifest contract, helper logic, live panel interactions and a headless mount of every entry. |
| `../../PreviewGallery.fixture.tsx` | Root-level test entry that mounts every entry; it lives at the root so the brand SVG under `src/sg/assets` is inside the app directory. |
| `../../PreviewStates.fixture.tsx` | Root-level test entry that mounts every declared state of every multi-state entry (same root placement reason). |
| `../../scripts/check-kit-coverage.mjs` | The gate: public barrel (`src/sg/index.ts`) exports resolved against module sources ↔ `covers` ↔ `INTEGRATION.md` ↔ tests, with `--self-test`. |
| `../../scripts/check-lazy-loading.mjs` | The lazy loading gate (enforces the rules below): no static specimen/page imports or static re-exports (`export … from`) in the registries, type-only forms allowed, every page has a dynamic loader, the group table covers the manifest exactly once, plain relative literal dynamic imports only (token-based scanner; string/template interiors and regex literals ignored), publish/CI wiring; `--self-test`. |
| `../../PreviewLazy.fixture.tsx` | Root-level test entry for the lazy specimen path (a deferred group shows the pane then the specimen; renderer identity compared against a module-load baseline across re-render and preload; preload). |
| `../../llms.txt` · `../../llms-full.txt` · `../../skills/nsh-solid-glass/` | Agent-facing docs generated by `scripts/gen-llms.mjs` and the consumer skill (issue #206); `scripts/check-docs-distribution.mjs` pins them (and the documented `llms*.txt` byte counts) and `publish-pages.sh` stages them at the docs-site root. They describe this catalog and the public kit for consumer agents — keep `SKILL.md` in sync when the Preview surface changes. |

## Dependency direction

```
theme/solid-glass.json
        │ token()
        ▼
src/sg/materials.ts ──► src/sg/ui.tsx ──► src/sg/Icon.tsx
        │                                  │
        └──────────────┬───────────────────┘
                       ▼
                 src/preview/**            (manifest, helpers, specimens, panel)
                       │
                       ▼
        src/pages/ComponentsPreview.tsx    (thin page wrapper)
                       │
                       ▼
              src/pages/registry.tsx       (the lazy route entry that imports preview via import())
```

- `src/preview/**` may read production primitives and materials. It must not be
  read by them.
- `src/sg/**` and `src/shell/**` MUST NOT import `src/preview/**`. The public
  `src/sg/preview/**` module is catalog-driven from props and never references
  the demo manifest, helpers, registry or pages (contract gate rule (s)).
- The only production edge is the page registry: `src/pages/registry.tsx` reaches
  `src/pages/ComponentsPreview.tsx` through its lazy dynamic `import()`, which imports
  `ComponentsPreviewPanel`; the demo wrapper imports the public `PreviewPanel` from
  `src/sg/preview`. The public panel imports only `nsh` and `src/sg` modules. The
  panel itself does not import the registry, the shell, any page or any external kit file.
- No external kit paths, tokens, manifest or generator is imported.

Boundary check (run from the repository root). The first command must print
nothing; the second must list only `nsh`, `nsh/base`, `nsh/test`, `src/sg` and
local preview imports:

```sh
grep -rn "preview" src/sg src/shell
grep -rn "^import .* from" src/preview --include='*.ts' --include='*.tsx' --exclude-dir=.nsh
```

## Routes and scenarios

- Home: Components Preview is the default route (first Start item). Overview is
  the second Start item and stays available.
- Web entry: `?page=preview` (also `#preview`) and `?page=overview` for the old
  home, through the initial-route logic in `src/pages/registry.tsx`.
- Native entry: `NSH_SG_PAGE=preview`, as used by `scripts/capture-macos.sh`.
  The web runtime has no `process.env`, so the environment variable is not a web
  mechanism; use the query there.
- Web scenario: `?page=preview&entry=Switch&variant=on&state=focus&theme=light`.
  Unknown `entry` / `variant` / `state` values fall back safely; a valid but
  unsupported state stays selected so the panel can explain why it is not
  rendered. `theme` only accepts `light` or `dark`.

## Adding a kit module (AI Elements, effects, …)

1. Add the module under `src/sg/kit/` and export it from `src/sg/index.ts`.
2. Add its name to the `INTEGRATION.md` catalog table.
3. Add one `catalogEntry({ id, category: "ai" | "effects", covers: ["Export", "Part"], … })`
   per component family in `src/preview/manifest.ts`, with the copy keys under
   `catalog.entry.<id>` in `locales/preview-catalog.en.yml` and
   `.zh-CN.yml`. Keep `covers` a literal single-line array: the gate reads it.
4. Add a renderer to `src/preview/specimens/` and spread its map in
   `src/preview/registry.tsx` — add the entry id to its `PREVIEW_RENDERER_GROUPS` group's `ids` list (and keep the group's `load` a literal dynamic import).
5. Name each export in a test file (the kit's own live test is ideal).
6. Run `node scripts/check-kit-coverage.mjs` and `node scripts/check-kit-coverage.mjs --self-test`.

## Tests

```sh
~/.local/bin/nsh test src/preview
```

The tests read the same manifest and helpers the panel uses. They pin unique
ids, at least one variant and state per entry, the full support matrix,
non-empty explanations for every unsupported state, the runtime-gap notes, the
registry inventory, unique `covers`, resolved locale keys, search/grouping, the
negative fallbacks (unknown ids, empty inventory, no search match), every live
entry mounting in the headless gallery, and the panel interactions.

**State honesty (issue #33 Batch 3, round 2):** every declared non-default
`(entry, state)` pair — 99 pairs over 61 multi-state entries (160 state cells) —
is rendered beside its `state=default` cell in `PreviewStates.fixture.tsx` and
must measurably differ from it in text, accessibility semantics, keyed views,
node types, layout or resolved view styles (`viewStyle`); a specimen that
ignores `props.state` fails `gallery.test.tsx` by name. `Textarea`'s default
variant is `filled` so `state=empty` clears real text; `InlineConfirm`'s focus
readout names its real initial focus (`Allow`).
