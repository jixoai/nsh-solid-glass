# Change: PreviewPanel bounded scroll bay and container-layer modals

Issue jixoai/nsh-solid-glass#189 (upstream lane for the consumer issue #737). Owner
report 2026-12-30 against a consumer's ComponentsPreview while using the
public `PreviewPanel` and the overlay kit.

## Why

Two defects were measured in a consumer (BoardPage bay 764 pt, Conversation
548 pt, SettingsScreen 376 pt in a 475 pt panel with no scrolling ancestor;
the page scrollHeight stayed 800) and on the window layer:

1. `PreviewPanel`'s specimen bay (`src/sg/preview/panel.tsx`) was a plain
   `well()` View with no height cap and no scroll, inside an unbounded
   column. A tall host page/composite renderer was clipped by the panel and
   could not be scrolled.
2. `Dialog`/`ConfirmDialog`/`AlertDialog`/`Sheet` always rendered on
   `nsh/base` `Dialog`'s native window layer (web: `DIV.nsh-v.nsh-modal` ->
   `DIV.nsh-root.nsh-desktop` -> `#app` -> `BODY`). A host canvas/card could
   not contain the modal: it covered the whole window.

## What changes

- **PreviewPanel bounded bay scroll.** Constants `BAY_MIN_HEIGHT = 170` and
  `BAY_MAX_HEIGHT = 420`; the `well()` View caps at `BAY_MAX_HEIGHT` with
  `overflow: "hidden"` and holds an inner `Scroll`
  (`testID` `${prefix()}-bay-scroll`) whose content carries
  `minHeight: BAY_MIN_HEIGHT, padding: 24, alignItems: "center",
  justifyContent: "center"`. The panel root and right column are a bounded
  flex chain (`flexGrow: 1, flexShrink: 1, minHeight: 0`; the wide rail is
  `maxHeight: 540` within it), so a short host box shrinks the bay instead of
  overflowing and a tall specimen scrolls inside the well. `${prefix}-bay`
  stays the bay (well) testID. Wide, narrow (<820) and compact (<520)
  layouts verified.
- **Additive `layer?: DialogLayer` (`"window" | "container"`, default
  `"window"`)** on `Dialog`, `ConfirmDialog`/`AlertDialog` and `Sheet`
  (`DialogLayer` exported from the barrel via the overlays wildcard).
  `"window"` is unchanged: the native `nsh/base` `Dialog` layer. `"container"`
  renders `ScopedDialog`/`ScopedSheet`: the same `popover()` glass pane,
  backdrop, `role`/accessible name/description, close controls, footer, body
  scroll and `testID`/`-panel`/`-backdrop` derivatives, as an in-tree
  `position: "absolute"` layer filling the nearest positioned ancestor (put
  `position: "relative"` on the canvas/card host). Focus enters the header
  Close on open (ConfirmDialog's existing post-open move then focuses the
  footer Cancel), Escape closes through a `keymap` binding while the layer is
  open, backdrop presses and close controls report `onOpenChange(false)`
  (uncontrolled sheets still close). `ScopedSheet` keeps no desktop
  title-bar band (the canvas is not the window edge).
- **Boundary (needs nsh core, documented not faked):** nsh 0.11.1 has no
  scoped modal host — only its native modal window layer gets the focus
  scope, focus restore, Tab trap, Escape/back routing and `aria-modal`
  inerting (`crates/nsh-core/src/core/mod.rs` `focus_opened_modals` /
  `tab_neighbor` / `scopeFocus`), and JS has no focused-node accessor. The
  in-tree container layer therefore does not trap Tab, restore focus on
  close, or keep Escape from controls outside the layer (its Escape binding
  is window-level while open; an open toast stack still takes it first). A
  real scoped dialog host is the longbridge/nsh upstream follow-up recorded
  on issue #189 (the reporter account has READ ONLY permission on
  longbridge/nsh, so no issue could be filed there).

## Tests and gates

- `src/sg/preview/preview-tall.fixture.tsx` + 2 live `panel.test.tsx` tests:
  tall specimen scrolls inside the 420 pt cap, bottom text clipped before
  scroll and visible after, short specimen keeps the 170 pt minimum, narrow
  and compact layouts scroll too.
- `src/sg/kit/container-layer.fixture.tsx` + `overlays.fixture.tsx`
  `CONTAINER LAYER` cell + 2 live `overlays.test.tsx` tests: dialog/
  alertdialog/sheet layer fills the canvas box, panel centred inside it,
  sheet at the canvas's right edge, header Close focused, Space/Escape close,
  backdrop press cancels, ConfirmDialog Cancel focused.
- Contract gate rule (z): 27 probes + 15 self-test cases (724 → 739
  self-checks); all existing rules stay green.
- Suite: 721 tests in 77 files (717 + 4). Docs: AGENTS.md, INTEGRATION.md
  (overlays catalog, consumer notes, PreviewPanel layout, next-release
  migration note), README ×12 test counts.

## Out of scope

- nsh core scoped modal host / focus trap / focus restore (upstream
  longbridge/nsh follow-up; documented on issue #189).
- Version/tag bump: the release lane cuts the tag and `SG_VERSION` per repo
  policy; no `SG_VERSION`/nsh.json change here.
