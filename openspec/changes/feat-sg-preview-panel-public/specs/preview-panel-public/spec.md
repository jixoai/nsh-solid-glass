# Public PreviewPanel (private-catalog Components Preview) spec

## Requirement: PreviewPanel renders any host-owned catalog
- **WHEN** a host mounts `<PreviewPanel entries renderers categories labels />`
  with plain-string entries and a renderer per entry id
- **THEN** the panel shows the same fused Solid Glass layout as the demo: a
  searchable grouped rail (overlaid search field, progressive edge blur on
  overflow), Variant and State `Select` pickers, one live specimen bay that
  remounts per `(entry, variant, state, locale, renderer identity)` scenario,
  and the metadata card (source, rendered by, summary, tags, covers, notes,
  runtime note).
- **WHEN** the host swaps `entries`, `categories`, `renderers` or `labels`
  while mounted
- **THEN** the panel re-renders with the new values (all four props are
  reactive: read through accessors); a catalog swap keeps the selection valid,
  labels re-label in place, and a renderer swap remounts the specimen bay — a
  module-level `WeakMap` assigns each renderer function a stable id carried in
  the scenario key, so `{ Widget: RenderA }` → `{ Widget: RenderB }` for the
  same selected entry redraws the bay and adding a renderer for a selected
  no-renderer entry replaces the failure.
- **WHEN** an entry has no renderer registered for its id
- **THEN** the bay shows the visible `noRenderer` failure message (not a blank
  bay).
- **WHEN** the panel is narrower than its narrow threshold (820 pt)
  **THEN** the rail becomes the component `Select` picker and the layout
  stacks; below 520 pt the Variant/State pickers stack.

- **WHEN** an entry's `category` is not in the host's `categories` list
  **THEN** it is appended in one synthetic group (`PREVIEW_OTHER_CATEGORY`)
  whose visible label is `labels.otherCategory` (English default `"Other"`,
  passed through `previewGroupEntries(entries, categories, otherLabel)`), so
  the demo and the specimen can localize it.

## Requirement: states and support are explicit, never faked
- **WHEN** an entry declares `states` (a subset of `PREVIEW_STATES`)
- **THEN** a declared state renders the live specimen; an undeclared state
  shows the unsupported explanation using `explanations[state]` if supplied,
  else the generic reason, and the State picker marks it unsupported.
- **WHEN** an entry has variants
  **THEN** the Variant picker lists them and the chosen variant id is passed to
  the renderer; an empty variants list shows `noVariants`.
- **WHEN** a search query matches nothing
  **THEN** the rail shows the no-match state with the query and a clear-search
  control; an empty `entries` list resolves to no selection instead of
  crashing.

## Requirement: deep links and theme
- **WHEN** the address query carries `entry`, `variant`, `state`, `theme`
  **THEN** the panel starts at that selection (unknown ids fall back safely, a
  valid undeclared state stays selected to show its explanation, `theme` is
  honoured only as `light`/`dark`) and re-applies it after mount if the host
  address settles late.

## Requirement: prop-driven labels with English defaults
- **WHEN** no `labels` are supplied
  **THEN** the panel uses `DEFAULT_PREVIEW_PANEL_LABELS` (English); a partial
  `labels` object overrides only the named fields via
  `resolvePreviewPanelLabels`.
- **WHEN** the demo mounts the panel with `t("preview.panel.*")` labels
  **THEN** a language switch re-labels the panel in place without remounting it.

## Requirement: testIDs derive from a prefix
- **WHEN** `testID` is `"x"`
  **THEN** internal testIDs are `x-rail`, `x-rail-panel`, `x-rail-scroll`,
  `x-rail-content`, `x-rail-search`, `x-search-count`, `x-rail-blur-top`,
  `x-rail-blur-bottom`, `x-component-picker`, `x-variant-picker`,
  `x-state-picker`, `x-bay`; default prefix `"preview"` keeps the demo tests
  unchanged.

## Requirement: public layer boundary, no new tokens
- **WHEN** `src/sg/preview/**` is built
- **THEN** every non-test/non-fixture file under `src/sg/preview/**` at any
  depth (recursive scan of every `.ts`/`.tsx`, not a fixed or flat list; only
  `*.test.*`/`*.fixture.*` basenames skipped) imports only `nsh`/`nsh/<subpath>`
  (never `nsh/i18n` in static, side-effect, re-export, `require` or dynamic
  import form, including `nsh/i18n?raw`/malformed `nsh/../i18n` specifiers and
  non-literal dynamic imports) and local `./…`/`../…` specifiers that stay
  inside `src/sg` (never `src/preview/**`, `src/pages/**`, `src/shell/**`),
  contains no literal hex and adds no theme/motion token; the contract gate
  proves the boundary with 41 self-test cases (39 negatives + 2 positives,
  incl. a nested fourth file, string/template literals containing import-looking
  text, a regex literal containing `//` before an import, query/malformed
  specifiers, `require`, and a non-literal dynamic import).

## Requirement: the demo and the Preview specimen localize every label
- **WHEN** the demo route mounts `ComponentsPreviewPanel`
- **THEN** it adapts `PREVIEW_ENTRIES`/`previewRenderers`/categories/labels into
  the public `PreviewPanel`; every `PreviewPanelLabels` field goes through
  `t()`, so a language switch relabels the panel in place (pinned by a test).
- **WHEN** the Preview `PreviewPanel` specimen mounts
- **THEN** every `PreviewPanelLabels` field goes through `t()` under
  `catalog.spec.preview.*` (`label.*` for the generic panel copy), so a zh-CN
  switch shows Chinese panel copy, and its container does not clip the panel.

## Requirement: the demo is the first consumer and one implementation
- **WHEN** the demo route mounts `ComponentsPreviewPanel`
- **THEN** it adapts `PREVIEW_ENTRIES`/`previewRenderers`/categories/labels into
  the public `PreviewPanel`, and the demo helpers delegate to the public helpers
  (one implementation); existing demo panel/gallery/helper tests stay green.
