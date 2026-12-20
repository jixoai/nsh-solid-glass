# Change: sg kit Batch 1 — date/time, color, emoji, collections and toolbar families

## Why

`src/sg` currently wraps the most common actions, forms, overlays and AI widgets,
but consumers still have to import raw headless `nsh/base` parts and style them
for several common families (issue #33). The demo's `nsh/base` reference pages
do not make those families available through the versioned public layer.

## What Changes

Add Solid Glass public wrappers (theme tokens, materials, continuous/concentric
corners, shared motion, prop-driven labels, keyboard/accessibility forwarding,
live Preview catalog entries, INTEGRATION inventory and tests) for:

- **Date and time:** `Calendar`, `DatePicker`, `TimeField`.
- **Color:** `ColorPicker`, `ColorArea`, `ColorSlider`, `ColorField`,
  `ColorSwatch`, `ColorEyeDropper`.
- **Emoji:** `EmojiPicker`.
- **Carousel:** `Carousel`, `CarouselContent`, `CarouselItem`,
  `CarouselPrevious`, `CarouselNext`, `CarouselPagination`,
  `CarouselPaginationItem`.
- **Data collections:** `DataTable`, `Tree`, `Scrollbar`.
- **Toolbars and menus:** `Toolbar`, `ToolbarGroup`, `ToolbarSeparator`,
  `MenuBar`, `MenuButton`, `Submenu`.
- **Layout helpers:** `AspectRatio` (View composition) and `Drawer`
  (Sheet-based), documented as SG compositions because nsh/base exports no
  components of those names.

## Impact

Additive public exports on top of `sg-v1.7.1`; existing components and the
theme/motion/runtime pins stay unchanged. Runtime stays nsh `0.10.1`
(`b799cb0`). Target release `sg-v1.8.0`.
