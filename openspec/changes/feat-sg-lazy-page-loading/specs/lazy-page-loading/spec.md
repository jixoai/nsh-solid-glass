# Lazy page loading, preload-on-intent and Solid Glass boot spinner

## Requirement: demo pages load as dynamic-import chunks
- **WHEN** the demo builds for web (`nsh package --target web`)
  **THEN** each page module (`src/pages/*.tsx`, `src/pages/showcase/*.tsx`) is reached only through a dynamic `import()` from the page registry; the main bundle carries the shell and home page only, and page chunks are `*.js` files listed in `#nsh-app` `chunks`.
- **WHEN** a page's chunk has not loaded yet and the page is selected
  **THEN** the content area shows the Solid Glass loading pane (kit `Spinner` 22 pt + localized label, `role="status"` polite, delayed so an instant load does not flash, reduced motion static), and once the chunk resolves the page replaces it inside the same `PageStack` shared wrapper.
- **WHEN** the same page is selected again
  **THEN** the cached component renders with no loading pane.
- **WHEN** a chunk import fails
  **THEN** the next intent/render retries the import (no permanently stuck loader).

## Requirement: preload on intent and after first paint
- **WHEN** a nav item in AppShell / NativeShell / UnifiedShell is hovered or focused and the shell has `onItemIntent`
  **THEN** the shell calls `onItemIntent(item.id)`; its look and behavior are unchanged when the prop is omitted.
- **WHEN** a page is selected in the demo
  **THEN** `nav.go` starts its preload immediately; the demo shells also pass `onItemIntent` to preload; after first paint an idle warm-up preloads the active page group's remaining pages.
- **WHEN** `PreviewPanel` receives `onEntryIntent`
  **THEN** it calls it for the hovered/focused rail entry and on selection change; omitted, behaviour is unchanged.

## Requirement: preview specimens load as dynamic-import chunks
- **WHEN** the preview panel renders an entry
  **THEN** only that entry's specimen group chunk is imported on demand; while loading it shows the Solid Glass loading pane; `previewRenderers`/`rendererFor` keep a stable function per entry.
- **WHEN** a group chunk has resolved and the entry is rendered again
  **THEN** the specimen renders immediately.
- **WHEN** the group table is checked against the manifest
  **THEN** every manifest entry id appears in exactly one group, and each group's keys match its id list.

## Requirement: Solid Glass boot spinner on the published web site
- **WHEN** `scripts/publish-pages.sh` stages a packaged web site
  **THEN** `scripts/web-boot.mjs` writes `sg-boot.css` (site file, no inline style/script), links it after `nsh-page.*.css`, replaces the `#status` spinner with the Solid Glass spinner geometry and colours derived from `theme/solid-glass.json`, and keeps nsh's failure screen working.
- **WHEN** `node scripts/web-boot.mjs --self-test` runs
  **THEN** it proves the transform, idempotence, theme-token colours, missing-`#status` rejection and CSP safety.

## Requirement: gate and no public visual change
- **WHEN** `node scripts/check-lazy-loading.mjs` runs
  **THEN** it proves the registries have no static page/specimen imports, every page has a loader, the preview group table covers the manifest exactly once, and the publish script invokes `web-boot.mjs`; `--self-test` proves each rule fails on a bad input.
- **WHEN** this change lands
  **THEN** no theme/motion token changes, no runtime pin change; the only public API additions are the optional `onItemIntent` on the three shells and optional `onEntryIntent` on `PreviewPanel`.
