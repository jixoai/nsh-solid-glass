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
  flex chain (`flexGrow: 1, flexShrink: 1, minHeight: 0` on the root, mid row
  and right column; the wide rail stays at its natural height - no stretch -
  within `maxHeight: 540`), so a short host box shrinks the bay instead of
  overflowing and a tall specimen scrolls inside the well. The bay View also
  carries `minHeight: BAY_MIN_HEIGHT`, so a short host floors the well at
  170 pt (a host below the panel's own usable height then clips the
  surrounding pane rather than collapsing the well). `${prefix}-bay` stays
  the bay (well) testID. Wide, narrow (<820) and compact (<520) layouts
  verified.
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
  inerting (`crates/nsh-core/src/core/focus.rs` `focus_opened_modals` at
  line 325 and `tab_neighbor` at line 511 at nsh v0.11.1 `9b9260c`; web
  `scopeFocus` in `crates/nsh-platform-web/web/nsh.js` line 10913), and JS
  has no focused-node accessor. The in-tree container layer therefore does
  not trap Tab, restore focus on close, or keep Escape from controls outside
  the layer (its Escape binding is window-level while open; an open toast
  stack still takes it first). A real scoped dialog host is the
  longbridge/nsh upstream follow-up tracked on issue #189; no issue has
  been filed in longbridge/nsh yet.

## Tests and gates

- `src/sg/preview/preview-tall.fixture.tsx` + 2 live `panel.test.tsx` tests
  (flexible root, so narrow/compact are real): tall host 1000×900 caps the
  bay at 420 pt with scroll, bottom text clipped before and visible after;
  short host 1000×475 and compact 500×500 floor the bay at 170 pt; narrow
  700×640 and compact 500×640 assert their picker/rail visibility, floor at
  170 on a short specimen and scrolling on the tall one; rail keeps its
  natural height (no stretch). Mutation checks: dropping the cap, minHeight
  clamp, mid-row flex, `narrow()` or the rail non-stretch each fail a test.
- `src/sg/kit/container-layer.fixture.tsx` + `overlays.fixture.tsx`
  `CONTAINER LAYER` cell + 3 live `overlays.test.tsx` tests: dialog/
  alertdialog/sheet layer fills the canvas box, panel centred inside it,
  sheet at the canvas's right edge, header Close focused, Space/Escape close,
  backdrop press cancels, ConfirmDialog Cancel focused and Tab does not leave
  the canvas; a mocked 44 pt desktop title bar asserts ScopedSheet keeps no
  title-bar band.
- Container-layer boundary: `animation` is ignored (the layer does not
  animate; the native window layer keeps its motion).
- Contract gate rule (z): 32 probes + 25 self-test cases (724 → 749
  self-checks); all existing rules stay green.
- Suite: 722 tests in 77 files (717 + 5). Docs: AGENTS.md, INTEGRATION.md
  (overlays catalog, consumer notes, PreviewPanel layout, next-release
  migration note), README ×12 test counts.

## Out of scope

- nsh core scoped modal host / focus trap / focus restore (upstream
  longbridge/nsh follow-up tracked on issue #189; no issue filed there yet).
- Version/tag bump: the release lane cuts the tag and `SG_VERSION` per repo
  policy; no `SG_VERSION`/nsh.json change here.
