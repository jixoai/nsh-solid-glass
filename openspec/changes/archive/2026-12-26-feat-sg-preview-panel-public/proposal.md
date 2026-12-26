# Change: public private-catalog PreviewPanel (ComponentsPreview for consumer projects)

Additive minor change on top of `sg-v2.9.6`: the Components Preview panel
itself becomes a public Solid Glass component with a plain-string, host-owned
catalog, so other projects can embed a private showcase of their own components
and business composites in the same Solid Glass panel — no demo imports, no
hard-coded catalog. Merged via PR #164 and released in `sg-v2.9.7`.

## Why

The patrol scope states: "为其它项目开发和维护组件，并展示到 ComponentsPreview 中；
ComponentsPreview 不仅仅是给我们自己使用，别的项目也需要做私有化展示". Today the
preview is demo-only: `src/preview/**` is demo code (`AGENTS.md` forbids
importing it as a kit), the panel hard-codes `PREVIEW_ENTRIES` and
`rendererFor` from the demo manifest/registry, and `src/sg/index.ts` exports
nothing for a consumer showcase. A consumer project that wants a private
Components Preview of its own composites (e.g. its `Sidebar`, `SessionCard`,
domain widgets) has no supported way to reuse the panel, its state matrix,
search/pickers, deep links or look.

## What changes

- **New public module `src/sg/preview/` (38th public module) exported from
  `src/sg/index.ts`** — the same fused panel the demo uses, parameterised by a
  host-owned catalog:
  - **`PreviewPanel`** (component): props `entries: readonly PreviewCatalogEntry[]`,
    `renderers: Readonly<Record<string, PreviewRenderer>>`,
    `categories?: readonly PreviewCatalogCategory[]`, `labels?: Partial<PreviewPanelLabels>`,
    `testID?: string` (default `"preview"`; internal testIDs derive from it),
    `style?: ViewStyle`. Reads `entries`/`renderers`/`categories`/`labels`
    through accessors/`computed` so a host can swap them while mounted. Same
    fused layout as the demo: searchable entry rail (with the overlaid search
    field + progressive edge blur), Variant/State Solid Glass Selects, live
    specimen bay (remounted per scenario), unsupported-state explanation,
    metadata card (source / rendered by / summary / tags / covers / notes /
    runtime note), `containerQuery` narrow (<820: rail becomes the component
    Select) and compact (<520) stacking. Deep links from the address query
    (`?entry=&variant=&state=&theme=`; `theme` only `light`/`dark`; safe
    fallbacks) like the demo.
  - **Catalog types**: `PreviewStateId` + `PREVIEW_STATES` (the 7 state ids
    `default|hover|focus|disabled|loading|empty|error`); `PreviewCatalogEntry`
    (`id`, `name`, `category` (string id), `tags?`, `summary?`, `source?`,
    `renderedBy?`, `covers?`, `variants` (`{ id, label, props? }`), `states`
    (subset of `PREVIEW_STATES`), `explanations?` (per-state refusal reasons),
    `notes?`, `runtimeNote?`); `PreviewCatalogCategory` (`id`, `label`,
    `icon?: IconName`); `PreviewRendererProps` (`{ variantId, state }`) and
    `PreviewRenderer`; `PreviewPanelLabels` +
    `DEFAULT_PREVIEW_PANEL_LABELS` (English defaults, prop-driven like the
    other kit labels) + `resolvePreviewPanelLabels(partial)`.
  - **Pure helpers** exported for hosts/tests: `previewResolveEntry`,
    `previewResolveVariant`, `previewResolveState`, `previewSupportFor`,
    `previewIsStateSupported`, `previewStateOptions`, `previewExplanationFor`,
    `previewFilterEntries`, `previewGroupEntries`, `previewParseSelection`
    (over plain-string entries; allowlisted / non-component).
  - No i18n import in the public module, no literal hex, no theme/motion token
    addition; uses the existing `src/sg` primitives/materials/motion/container/
    progressive-blur. The public module must not import demo code
    (`src/preview/**`, `src/pages/**`, `src/shell/**`).
- **Demo becomes the first consumer**: `src/preview/ComponentsPreviewPanel.tsx`
  keeps its route/test surface but adapts `PREVIEW_ENTRIES` + `previewRenderers`
  + demo categories + `t("preview.panel.*")` labels into the public
  `PreviewPanel`; the demo `src/preview/helpers.ts` delegates to (or is replaced
  by) the public helpers so there is one implementation. Demo tests
  (`panel.test.tsx`, `gallery.test.tsx`, `helpers.test.ts` as migrated) stay
  green; language switch relabels in place.
- **Preview catalog entry `PreviewPanel`** (category `shell` or `primitive`,
  covers `["PreviewPanel"]`) with a private mini-catalog specimen (two private
  entries with plain-string copy and their own renderers) demonstrating the
  private showcase and proving a non-demo catalog works live.
- **Tests**: `src/sg/preview/panel.test.tsx` (+ fixture) — private catalog with
  plain-string entries renders/filters/picks/bay-remounts/variant+state/notes/
  unsupported explanation/depth link parse/theme apply/labels override/entries
  swap/narrow layout/testID prefix; helper unit tests (resolve/filter/group/
  parse/support); demo panel tests stay green; gallery mounts the new entry.
- **Contract gate**: pin the public preview module boundary (no i18n import, no
  hex, no demo imports, catalog-driven without hardcoded `PREVIEW_ENTRIES`) with
  self-test negatives; update the self-check count truthfully.
- **Docs**: `INTEGRATION.md` — a "Private showcase (`PreviewPanel`)" subsection
  under the consumer contract with a short example (own entries + renderers +
  labels), the pin paragraph/current-tree counts, and a next-release migration
  note (frozen historical notes verbatim); `AGENTS.md` current-tree bullet for
  the new 38th module/component and counts; `README` ×12 counts; `src/preview/README.md`
  notes the panel is now built on the public `PreviewPanel`.
- **OpenSpec**: this change's proposal/spec/tasks; archive at release.

## Limits

- The host owns its entries, copy and renderers; the panel never ships a
  consumer's catalog, and private entries stay in the consumer's app.
- Variant `props` metadata is descriptive only (as in the demo manifest); the
  renderer reads `variantId`/`state` itself.
- Deep links only read the address query (`?entry=&variant=&state=&theme=`);
  no router dependency, no history writes.
- Headless verification is nsh 0.11.0 (`platform: "macos"` / web where hooks
  need it); real-host visual capture stays at the demo's existing evidence
  level.
