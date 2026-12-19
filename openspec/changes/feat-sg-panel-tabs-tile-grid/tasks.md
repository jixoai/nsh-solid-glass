# Tasks: panel tabs and tile grid

- [x] Extend `Tabs` with `orientation` and an opt-in scrollable strip (edge fade, hidden scrollbar), unchanged
      pill/underline output by default.
- [x] Add `PanelTabs`: controlled tabs/value, add/close callbacks, dirty dot + modified accessible name, closable
      tabs, horizontal/vertical overflow with selected/new-tab auto-reveal.
- [x] Keep visited panels mounted (`keepMounted` default true), hidden and inert, out of the accessibility tree.
- [x] Tab-list keyboard from nsh/base (arrows, Home/End, Space/Return); close/add/orientation as separate focusable
      buttons with their own labels.
- [x] Prop-driven labels with English defaults and a partial override; no i18n import in `src/sg/**`.
- [x] Add `TileGrid`: measured auto/explicit columns, row-major packing with spans, deterministic metrics/rects.
- [x] Overlay in the same coordinates above cells, non-interactive by default; `overlayInteractive` opt-in.
- [x] Intrinsic height by default; `height`/`maxHeight` inner scroll with the overlay scrolling with content.
- [x] Public exports, INTEGRATION.md, manifest entries, specimens and en/zh-CN locale keys.
- [x] Headless tests for every behavior above; geometry checked against the runtime layout tree.
- [x] `nsh check`, `nsh test`, `nsh build` and all `scripts/check-*.mjs` gates green.
- [ ] Independent review and a new tag (release prep, outside this change).
