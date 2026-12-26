# Tasks: feat-sg-preview-panel-public

Merged via PR #164 and released in `sg-v2.9.7` (archived).

Additive minor on top of `sg-v2.9.6`: a public `PreviewPanel` over a host-owned
plain-string catalog (private Components Preview for consumer projects). No
theme/motion token or runtime change.

- [x] `src/sg/preview/{catalog.ts,panel.tsx,index.ts}`: types, `PREVIEW_STATES`,
  pure helpers, `PreviewPanelLabels`/`DEFAULT_PREVIEW_PANEL_LABELS`/
  `resolvePreviewPanelLabels`, `PreviewPanel` component with the demo's fused
  layout, catalog-driven (no hardcoded demo catalog), deep links from the
  address query, testID prefix; barrel exports (explicit names), types exported.
- [x] Demo adapts: `src/preview/ComponentsPreviewPanel.tsx` builds the public
  catalog from `PREVIEW_ENTRIES` + `previewRenderers` + `PREVIEW_CATEGORY_ORDER`/
  `PREVIEW_CATEGORY_KEYS`/`CATEGORY_ICONS` and `t("preview.panel.*")` labels;
  `src/preview/helpers.ts` delegates to (or replaced by) the public helpers;
  language switch relabels; demo tests green.
- [x] Preview catalog entry `PreviewPanel` (covers `["PreviewPanel"]`) with a
  private mini-catalog specimen; Preview/manifest/registry/i18n copy updated;
  kit coverage gate allowlists helpers (`previewResolveEntry` …,
  `DEFAULT_PREVIEW_PANEL_LABELS`, `resolvePreviewPanelLabels`, `PREVIEW_STATES`).
- [x] Tests: `src/sg/preview/*.test.ts(x)` + fixture (private catalog live
  interactions, helpers, labels override, entries swap, depth link parse/theme,
  testID prefix, narrow layout, no-renderer failure); demo panel/gallery/helpers
  tests updated; full suite.
- [x] Contract gate: public preview boundary probes (no i18n/hex/demo imports,
  catalog-driven) + 41 self-test cases (39 negatives + 2 positives) covering
  the recursive `src/sg/preview/**` walk, string/template literals, regex
  literals with `//`, query/malformed/`require`/non-literal dynamic imports;
  self-check count updated (533 self-checks).
- [x] Docs: `INTEGRATION.md` private-showcase section + pin/current-tree counts +
  next-release migration note (frozen historical notes verbatim); `AGENTS.md`
  current-tree bullet + counts; README ×12; `src/preview/README.md`.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `feat/sg-preview-panel-public`.
