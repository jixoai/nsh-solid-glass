# Immersive AppShell spec

## Requirement: fullBleed content mode
- **WHEN** `AppShell` gets `contentMode="fullBleed"`
- **THEN** the page is rendered without an outer `Scroll`, without horizontal/top page padding and without the `contentMaxWidth` cap; `PageStack` fills the content region so the page owns full width and height and its own scrolling. This works in classic and `floatingCanvas` (where the floating card's inset/corners still bound the content). Existing `"padded"` default is unchanged and `showStatusDock={false}` still hides the dock.

## Requirement: topBar slot
- **WHEN** `AppShell` gets `topBar` (element or `(activeId) => element`) and optional `topBarPlacement`
- **THEN** the slot renders inside the native `TitleBar`, preserving window drag, traffic-light/caption inset and safe areas. `topBarPlacement="center"` (default) keeps title/subtitle and gives the slot the flexible center; `"replaceTitle"` replaces title/subtitle. On narrow/drawer widths with a top bar, title/subtitle give way so the slot stays usable, while the rail toggle and header actions remain.

## Requirement: PanelTabs parts and actions
- **WHEN** `PanelTabs` gets `parts="strip"` it renders only the tab strip (plus add/orientation controls and `actions`), sized to fill a top-bar row; **WHEN** `parts="panels"` it renders only the panel area and fills its container; **WHEN** `parts="all"` (default) both render as before. `actions` renders beside the built-in add/orientation controls for horizontal and vertical strips; `renderPanel` is optional in strip-only use.

## Requirement: PanelTab status and rich tooltip
- `PanelTab.status?: "idle" | "ok" | "busy" | "warn" | "error"` (exported `PanelTabStatus`) renders an accessible status signal beside the title in horizontal and vertical strips; `statusLabel` overrides the accessible text, defaulting to `PanelTabsLabels.status` or English defaults.
- `PanelTab.tooltip?: JSX.Element | string` renders rich hover content through the kit's `HoverCard` (placement right in vertical strips, bottom in horizontal), with hover delay `PanelTabsProps.tooltipDelay` (default 350ms) and accessibility via `tooltipLabel` (or the string itself). Tabs keep their native tab-list behavior and close/add/orientation controls.
