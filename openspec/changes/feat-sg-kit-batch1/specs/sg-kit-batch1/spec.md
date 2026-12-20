# SG kit Batch 1 spec

## Requirement: Date and time wrappers
- **WHEN** a consumer renders `Calendar`, `DatePicker` or `TimeField` from `src/sg`
- **THEN** the headless `nsh/base` behaviour is preserved (selection, range, keyboard, time segments) while the parts wear Solid Glass field/popup materials, continuous/concentric corners and shared motion; labels and accessibility props are forwarded and the live Preview entry renders the real controls.

## Requirement: Color family wrappers
- **WHEN** a consumer composes `ColorPicker` with `ColorArea`, `ColorSlider`, `ColorField`, `ColorSwatch` and `ColorEyeDropper`
- **THEN** thumb/track/field/swatch parts use SG recipes and radii, with accessible labels and drag/keyboard updates surfaced through the native callbacks.

## Requirement: EmojiPicker wrapper
- **WHEN** `EmojiPicker` opens with search, groups and skin-tone controls
- **THEN** its search bar/list/rows wear SG glass styling over the native virtualized picker, labels are overridable and selection/query callbacks remain intact.

## Requirement: Carousel wrappers
- **WHEN** a consumer composes Carousel parts
- **THEN** slides, previous/next buttons and pagination items wear SG controls and concentric pill/dot states with accessibility labels and controlled `index` behaviour preserved.

## Requirement: DataTable, Tree and Scrollbar wrappers
- **WHEN** `DataTable` renders columns/rows/sort/selection/empty state, `Tree` renders expandable rows, or `Scrollbar` renders a track/thumb
- **THEN** the SG wrapper supplies themed header/row/cell/empty/tree/track styles while forwarding refs, keyboard and callbacks exactly as `nsh/base` defines.

## Requirement: Toolbar and menus
- **WHEN** `Toolbar`/`ToolbarGroup`/`ToolbarSeparator`, `MenuBar`, `MenuButton` or `Submenu` render
- **THEN** the SG wrapper styles the bar/group/separator/menu surfaces through SG materials and forwards items/selection/system menu behaviour with accessible names.

## Requirement: AspectRatio, Drawer and Scrollbar helpers
- **WHEN** a consumer imports `AspectRatio`, `Drawer` or `Scrollbar`
- **THEN** `AspectRatio` provides a ratio-constrained View, `Drawer` composes the existing SG `Sheet` with a side/edge preset, and `Scrollbar` wraps the native scrollbar with SG track/thumb tokens; docs state which names are SG compositions rather than native `nsh/base` components.

## Requirement: Public surface and gates
- Every new export is listed in `src/preview/manifest.ts` covers, `INTEGRATION.md`, and at least one test; Preview entries render live specimens; `check-kit-coverage`, `check-corners`, `check-motion`, `check-i18n`, `check-contrast`, `check-neutrality` and all other gates pass; version is `1.8.0`.
