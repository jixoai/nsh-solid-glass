# Change: panel tabs and tile grid

## Why

Consumer apps that use the Solid Glass public layer build multi-document workspaces and tile dashboards. They
currently hand-roll both: a tab strip with add/close/dirty state and independent panels, and a measured grid with
an overlay for connection lines, particles or cursors. Hand-rolled copies drift from the layer's corners, motion,
materials and accessibility, and each consumer pays for the same layout and focus work.

Issues #51 and #52 define the required public API. This change adds `PanelTabs` (with the base `Tabs` extended for
orientation and overflow) and `TileGrid`, both native nsh implementations on the existing materials and motion
vocabulary.

## What Changes

- `Tabs` gains `orientation` (`"horizontal"` default, `"vertical"`) and an opt-in `scrollable` strip that uses a
  native horizontal/vertical scroll view with hidden scrollbars and fading edges. The existing pill and underline
  looks, indicator spring and motion stay unchanged when neither is used.
- New public `PanelTabs` in `src/sg/kit/navigation.tsx`:
  - controlled `tabs`/`value`/`onChange`, optional `onAddTab`/`onCloseTab`, per-tab `dirty`, `closable`, `disabled`;
  - controlled `orientation` with an optional built-in toggle via `onOrientationChange`/`showOrientationToggle`;
  - horizontal and vertical overflow scrolling, selected/new-tab auto-reveal, edge fades;
  - `renderPanel(tab)` with `keepMounted` (default true): visited panels stay mounted, hidden panels are inert and
    out of the accessibility tree;
  - all copy through `PanelTabsLabels` with English defaults and a partial override, no i18n import;
  - the runtime `Tabs`/`Tab` parts keep arrows, Home/End, Space and Return; close/add/orientation controls are
    separate focusable buttons (close buttons are drawn outside the tab list, over the tab's trailing edge, so the
    list's roving focus is not disturbed).
- New public `TileGrid` in `src/sg/kit/grid.tsx`:
  - responsive row-major packing with explicit `columns` or auto columns from the measured width
    (`minColumnWidth`, `maxColumns`), `colSpan`/`rowSpan`, fixed `rowHeight`, `gap`/`padding`;
  - deterministic `TileGridMetrics` (`width`, `height`, `columns`, `rows`, `gap`, `rects`) reported through
    `onMetricsChange`;
  - `renderCell(item, { index, rect, selected })` and an `overlay` element or render callback in the same content
    coordinates, above the cells, non-interactive by default (`overlayInteractive` opt-in);
  - intrinsic content height by default; `height`/`maxHeight` makes the grid scroll inside itself with the overlay
    scrolling with the content;
  - every cell mounted (no virtualization); no business copy and no i18n import.
- Public exports, `INTEGRATION.md`, Components Preview entries/specimens and en/zh-CN locale keys.
- Tests: orientation/layout, add/close/dirty, keepMounted retention and hidden a11y, keyboard (arrows/Home/End/
  Space/Return and the action buttons), overflow auto-reveal at both orientations, tile metrics/rects/spans,
  responsive column changes, overlay pointer behavior and coordinate consistency, constrained scrolling, empty
  grid.

## Impact

- Public layer only: `src/sg/kit/navigation.tsx` (additive `Tabs` props + `PanelTabs`), new
  `src/sg/kit/grid.tsx`, `src/sg/index.ts`, `INTEGRATION.md`.
- Demo/preview: manifest, specimens, locales and tests. `src/pages/**` and the shells are unchanged.
- No theme, runtime pin or version bump; release prep and tagging happen separately.
