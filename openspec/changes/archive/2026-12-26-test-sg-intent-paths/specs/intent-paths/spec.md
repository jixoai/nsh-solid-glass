# Intent platform paths spec (Windows strip + phone tabs)

## Requirement: Windows nav strip fires `onItemIntent`
- **WHEN** `NativeShell` renders on `platform: "windows"` with `onItemIntent` and an item in `id:native-nav-strip` is hovered or takes keyboard focus
  **THEN** `onItemIntent(id)` fires with that item's id, and pressing the item still navigates.

## Requirement: Phone bottom bar fires `onItemIntent`
- **WHEN** `NativeShell` renders at phone width (420×850) on the phone layout forced with `forceMobile` on a desktop engine with `onItemIntent` and a tab in `id:native-mobile-nav` is hovered or takes keyboard focus
  **THEN** `onItemIntent(id)` fires with that item's id, and pressing the tab still navigates.
- **WHEN** headless phone hover (and keyboard focus, which nsh 0.11.0 does not move on a touch idiom) is unsupported by the runtime
  **THEN** the test forces the same phone bottom bar on a desktop engine (`forceMobile` at 420×850) for the hover/focus wiring, pins the phone idiom's press navigation, and the docs record that boundary instead of claiming hover/focus coverage on the phone idiom.

## Requirement: docs match measured coverage
- **WHEN** this change lands
  **THEN** the recorded limit in `AGENTS.md` / `INTEGRATION.md` names exactly which NativeShell paths are covered by live tests and which remain unmeasured; no production code, theme/motion/runtime/version change.
