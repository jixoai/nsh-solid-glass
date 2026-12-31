# Shell header brand spec (unified three-column header)

## ADDED Requirements

### Requirement: one header block owns the brand in every shell

`AppShell`, `NativeShell` and `UnifiedShell` MUST render the brand in their top
header region and MUST NOT render the brand in the sidebar body or its overlay
header. The sidebar starts with the optional `sidebarSearch` row and the nav
list.

#### Scenario: brand is in the header, not the sidebar
- **WHEN** any shell is mounted at 1280×900
- **THEN** the brand mark/name is inside the header testID region (`sg-shell-bar`, `native-toolbar-bar` / `native-sidebar-bar`, `unified-main-bar` / `unified-sidebar-bar`) and no brand mark exists inside the rail/sidebar panel

### Requirement: brandMode selects the brand block (none / logo / full)

Each shell accepts optional `brandMode?: "none" | "logo" | "full"` (default
`"full"`). `"none"` renders no brand mark, name or subtitle; `"logo"` renders
the brand mark only; `"full"` renders mark + name + subtitle. On narrow bars
(compact toolbar, phone layout, drawer width, unified narrow) the brand shrinks
to the mark only (`"none"` stays empty).

#### Scenario: brandMode none
- **WHEN** `brandMode="none"` on any shell
- **THEN** no brand mark (`sg-brand-mark` / `native-brand-mark` / `unified-brand-mark`), brand name or subtitle renders; the toggle and actions remain

#### Scenario: brandMode logo
- **WHEN** `brandMode="logo"` on any shell
- **THEN** the brand mark renders and the brand name/subtitle do not

#### Scenario: brandMode full (default)
- **WHEN** `brandMode` is omitted or `"full"` at a wide desktop width
- **THEN** mark, name and subtitle render in the left header cluster

### Requirement: page title/subtitle are centered in the header

On wide desktop widths the page `title`/`subtitle` block MUST be horizontally
centered in the middle region between the left brand cluster and the right
actions, without overlapping either; on narrow widths (drawer width, compact
size class) it falls back to left-aligned after the brand. `topBarPlacement`
and `topBar` keep their existing behaviour: `"replaceTitle"` replaces the title
block; `"center"` keeps the title visible beside the slot on wide widths and
yields on narrow widths.

#### Scenario: centered title on a wide desktop
- **WHEN** a shell is mounted at 1280×900 with a title and subtitle
- **THEN** the title block's center x is within ±8 pt of the middle region's center and its frame does not overlap the brand block or the actions

#### Scenario: narrow width falls back to left alignment
- **WHEN** the shell is mounted at drawer width (or a compact size class)
- **THEN** the title renders left-aligned after the brand/toggle, never overflowing the bar, and the subtitle stays hidden where the shell already hid it (AppShell drawer, NativeShell compact toolbar, UnifiedShell narrow)

### Requirement: shell chrome contracts stay intact

The change MUST keep the existing shell chrome contracts: AppShell full-width
`TitleBar`, NativeShell split `TitleBar` panes (sidebar pane owns the left
controls, toolbar pane ends at the caption edge), UnifiedShell floating split
control row (sidebar/main panes), `barHeightInitial` snapshot and lazy bar-frame
styles (issue #141), window caption controls and `titleBar().left/right`
reserves, safe-area padding, all existing slots (`topBar`, `toolbarLeading`,
`sidebarHeader`, `sidebarSearch`, `headerMeta`, `headerActions`,
`languageControl`, `railFooter`, `floatingPanels`, `statusLeft/Right`) and the
`sidebarBlur` ramps.

#### Scenario: existing slots still render
- **WHEN** a consumer passes `sidebarSearch`, `toolbarLeading`, `headerMeta`, `headerActions` or `topBar`
- **THEN** each renders in its documented position (search at the sidebar top, leading before the title, meta/actions at the right, topBar per `topBarPlacement`)

### Requirement: Preview showcases the three brandMode options

The Preview shell specimens (`AppShell`, `NativeShell`, `UnifiedShell`) MUST
offer `brand-logo` and `brand-none` variants besides the default (`full`), with
en + zh-CN copy, so all three brand modes can be inspected live.

#### Scenario: variant switch
- **WHEN** the Preview `AppShell` entry switches to `brand-logo` / `brand-none`
- **THEN** the specimen renders the logo-only / no-brand header
