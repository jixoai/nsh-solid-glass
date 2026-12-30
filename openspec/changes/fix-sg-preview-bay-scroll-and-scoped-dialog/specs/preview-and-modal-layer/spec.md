# PreviewPanel bay scroll and container-layer modals spec

## Requirement: a tall specimen scrolls inside the bounded bay
- **WHEN** a host renderer is taller than the bay (`BAY_MAX_HEIGHT = 420`)
- **THEN** the `well()` View caps at `BAY_MAX_HEIGHT` with `overflow: "hidden"` and an inner `Scroll` (`${testID}-bay-scroll`, content `minHeight: 170`, `padding: 24`) scrolls the specimen; the bottom text is clipped before scrolling and visible after, and the host box does not overflow.

## Requirement: a short specimen keeps the minimum well height
- **WHEN** the specimen is shorter than the minimum (or the host box is shorter than the bay)
- **THEN** the bay View keeps `minHeight: BAY_MIN_HEIGHT = 170` and the short specimen is not clipped (a host below the panel's own usable height clips the surrounding pane instead of collapsing the well).

## Requirement: the panel is bounded by its host box
- **WHEN** the host gives `PreviewPanel` a box shorter than its content
- **THEN** the root/mid-row/right-column flex chain (`flexGrow: 1, flexShrink: 1, minHeight: 0`) shrinks the bay (never overflowing the panel); the wide rail keeps its natural height (no stretch) within `maxHeight: 540`; narrow (<820) and compact (<520) layouts show their picker and keep the bounded bay scroll.

## Requirement: additive `layer` on Dialog/ConfirmDialog/AlertDialog/Sheet
- **WHEN** `layer` is omitted (default `"window"`)
- **THEN** `Dialog`/`ConfirmDialog`/`AlertDialog`/`Sheet` render on the native `nsh/base` `Dialog` layer exactly as before (focus trap, focus restore, Escape/back/backdrop close, Sheet window inset unchanged).
- **WHEN** `layer="container"`
- **THEN** `ScopedDialog`/`ScopedSheet` render the same glass pane, backdrop, role/name/description, close controls and `testID`/`-panel`/`-backdrop` derivatives as an absolute layer filling the nearest positioned ancestor; Escape cancels via `keymap`; backdrop press and close controls report `onOpenChange(false)`; the sheet keeps no desktop title-bar band (`insetWindow={false}`); `animation` is ignored. Focus enters the header Close (ConfirmDialog moves it to the footer Cancel after open); Tab is not trapped and focus is not restored (nsh 0.11.1 has no scoped modal host/focused-node accessor) — documented boundary, not faked.

## Requirement: gates pin both changes
- **WHEN** `node scripts/check-kit-contracts.mjs --self-test` runs
- **THEN** rule (z) pins the bay constants/scroll/min/max height/overflow/flex chain/non-stretching rail, `DialogLayer` type and prop, `ScopedDialog`/`ScopedSheet` shapes (role/name, focus, Escape, backdrop, absolute layer, `insetWindow={false}`), the layer branches and ConfirmDialog/Sheet forwarding (32 probes + 25 self-test cases; 724 → 749 self-checks).
