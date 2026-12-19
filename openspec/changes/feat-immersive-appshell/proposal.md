# Change: Immersive AppShell — full-bleed content, top-bar slot and rich PanelTabs

## Why

Consumer apps (a canvas workspace, a browser panel) need the right content region to be fully
immersive: no AppShell page padding, no width cap, no outer Scroll, no dock, and their
document tabs/status in the top bar instead of the body. They also need to split
`PanelTabs` so the tab strip lives in the AppShell top bar while panels fill the body,
with per-tab connection/stream health signals and rich hover tooltips.

## What Changes

- **AppShell contentMode** (issues #72/#73): add `contentMode?: "padded" | "fullBleed"` to
  `AppShellProps` (default `"padded"`, unchanged). `"fullBleed"` renders no outer `Scroll`,
  no page padding, no `contentMaxWidth` cap, and fills the content region (`PageStack fill`),
  preserving the shell's bar/rail/safe-area boundaries and the floating card inset/corners
  when `floatingCanvas` is on. Pair with the existing `showStatusDock={false}`.
- **AppShell topBar slot**: add `topBar?: JSX.Element | ((activeId: string) => JSX.Element)`
  and `topBarPlacement?: "center" | "replaceTitle"` (default `"center"`). The slot renders
  inside the native `TitleBar` so drag, traffic-light/caption insets and safe areas stay
  intact. `"center"` keeps title/subtitle with a flexible center slot; `"replaceTitle"`
  replaces title/subtitle; on narrow/drawer widths title/subtitle give way to the slot.
- **PanelTabs split + actions** (issues #72/#73): add `parts?: "all" | "strip" | "panels"`
  (default `"all"`), trailing `actions?: JSX.Element` in the strip header, and
  `tooltipDelay?: number` (default 350ms). `renderPanel` becomes optional for strip-only use.
  A controlled strip instance can live in `AppShell.topBar` while a panels instance fills the
  full-bleed body.
- **PanelTab status + rich tooltip** (issue #73): add
  `status?: "idle" | "ok" | "busy" | "warn" | "error"` (exported `PanelTabStatus` with
  accessible labels via `statusLabel` or `PanelTabsLabels.status`), and
  `tooltip?: JSX.Element | string` + `tooltipLabel?: string` rendered through the kit's
  `HoverCard` with configurable delay and accessibility. Both horizontal and vertical
  strips render icons, titles, status signal, dirty/count/close and tooltips.
- **Docs/preview/tests/version**: INTEGRATION workspace + browser composition examples, preview
  specimen status/tooltip demonstration, fixtures/tests for geometry/placement/parts/status/
  tooltip/actions at 1440/760/390/classic/floating/light/dark; bump to `sg-v1.7.0`.

## Impact

- Additive public APIs on `AppShell` and `PanelTabs`; existing defaults and the `"padded"`
  AppShell layout are unchanged. No theme token, motion or runtime change; runtime stays nsh
  `0.10.1` (`b799cb0`); release tag `sg-v1.7.0` on top of `sg-v1.6.0`.
