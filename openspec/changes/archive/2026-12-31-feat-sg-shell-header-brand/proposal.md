# Change: unified shell header — brand in the top bar (three brandMode) + centered page title

Owner 2026-12-31 (live request + screenshot), on top of `sg-v2.13.2` (`ce11750`).
Additive public prop (`brandMode`) + layout change in the three shells; no
theme/motion/runtime change, no breaking API.

## Why

Owner 2026-12-31: "我想统一修改一下左上角这里的布局" — the top-left currently
splits the brand and the page header across two rows/regions:

- top bar: `[collapse toggle] [page icon] title / description ......... actions`
- sidebar first row: `[logo] brand name / subtitle`
- then the nav list.

Owner's wireframe:

```
icon logo title         <center>header</center>        <right>actions</right>
icon logo subtitle   <center>description</center>     <right>actions</right>
list list
list list
```

and the brand has three modes:

- `"none"` (低调): brand removed; the bar carries only functional content and buttons;
- `"logo"` (常见): only the logo mark;
- `"full"` (强调): logo + name + subtitle (the discussed default).

## What changes

- **One header block, three columns**, in every shell: left = navigation toggle +
  brand block (per `brandMode`); middle = page `title` / `subtitle` centered;
  right = meta / actions / window captions (unchanged). The brand leaves the
  sidebar (AppShell rail header overlay, NativeShell sidebar overlay header,
  UnifiedShell sidebar body) — sidebars start with the optional search row and
  the nav list.
- New optional prop `brandMode?: "none" | "logo" | "full"` (default `"full"`) on
  `AppShell`, `NativeShell` and `UnifiedShell`. `brandMode="none"` draws no mark,
  name or subtitle anywhere; `"logo"` draws the mark only; `"full"` draws mark +
  name + subtitle. Narrow/compact bars (compact toolbar / phone / drawer width /
  unified narrow) keep the mark only to preserve the title's room.
- AppShell / NativeShell / UnifiedShell keep their skins' chrome contracts:
  AppShell full-width `TitleBar`, NativeShell split `TitleBar` panes, UnifiedShell
  floating split control row over sidebar/main. Existing slots (`topBar`,
  `toolbarLeading`, `sidebarHeader`, `sidebarSearch`, `headerMeta`,
  `headerActions`, `languageControl`, `railFooter`, `floatingPanels`) and
  `topBarPlacement` semantics stay.
- Centered title: on wide desktop widths the title/subtitle block is centered in
  the middle region between brand and actions; on narrow widths (drawer width /
  compact size class) it falls back to left-aligned after the brand; `topBar`
  `"replaceTitle"` still replaces it (unchanged); with `topBarPlacement="center"`
  the title stays visible beside the slot.
- Demo shells keep `brandMode="full"` (default). Preview shell specimens gain
  `brand-logo` / `brand-none` variants showing the three modes; `PageHeader`
  (kit) is unchanged.
- Quantified: contract gate probes + self-tests for `brandMode` (three shells),
  the brand block (not in the sidebar), the centered title and the docs; layout
  tests for all three shells across widths.

## Non-goals

- No change to the kit `PageHeader` component, SmallWindow, HUD, PreviewPanel or
  the edge-fade request (a separate OpenSpec `feat-sg-edge-fade`).
- No theme token, motion timing, runtime pin or version bump in this change.
