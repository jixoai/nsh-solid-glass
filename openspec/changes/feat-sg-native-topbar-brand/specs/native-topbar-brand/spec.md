# NativeShell top-bar brand + Windows top-band inset + capsule selected radius (issue #214)

## ADDED Requirements

### Requirement: NativeShell brand lives in the top toolbar

`NativeShell` MUST render the brand block in the main toolbar (`native-toolbar-brand`) in every
desktop sidebar mode, including the expanded `full` mode; the sidebar TitleBar pane MUST keep
only the collapse toggle and the optional `sidebarHeader` slot (no `native-sidebar-brand`).
`brandMode` (`"none" | "logo" | "full"`, default `"full"`) MUST still control what the toolbar
brand draws: `"none"` nothing, `"logo"` the mark only, `"full"` mark + name + subtitle, with
narrow/compact/drawer/mobile bars shrinking `"full"` to the mark only. The brand wrapper MUST
stay shrinkable with the mark in a non-shrinking holder so long names ellipsize inside the
toolbar and never overlap the title region or actions.

#### Scenario: expanded NativeShell shows the brand in the toolbar
- **WHEN** `NativeShell` is at 1280×900 on `platform: "macos"` in mode `full` with a brand
- **THEN** `native-toolbar-brand` is visible with the brand mark, and `native-sidebar-brand` does not exist

#### Scenario: brandMode none draws no brand in the toolbar
- **WHEN** `brandMode="none"`
- **THEN** no `native-toolbar-brand` / `native-brand-mark` renders

### Requirement: NativeShell sidebar top band reserves system room only where the runtime reports it

The sidebar top band MUST NOT bake a macOS traffic-light inset: its left inset comes only from
the runtime's `titleBar().left` (0 on Windows / Linux / web; ≈77 pt on macOS), read reactively;
on Windows every NativeShell band (frameless Acrylic and framed Mica) MUST lay the collapse
toggle and slot out from the pane's small padding with no macOS offset. A test MUST pin that
the toggle/slot x under `platform: "windows"` with `titleBar().left` 0 is not shifted by a fixed
inset, and that macOS `titleBar().left` 77 still offsets where the pane overlaps the controls.

#### Scenario: Windows has no macOS left room
- **WHEN** `platform: "windows"` and `titleBar().left` is 0
- **THEN** `native-sidebar-header`'s toggle sits at the pane's left padding and no brand/slot x is shifted by a fixed macOS inset

### Requirement: A selected action inside a capsule follows the capsule curve

A button `selected` inside the `toolbarActions` / `toolbarLeading` capsule (pill radius 999,
padding 3/2) MUST use a selected radius that follows the capsule's inner curve (pill, e.g.
`concentric(999, 3)` / 999) so the highlight tracks the capsule outline, for the first, middle
and last buttons of a 3+ button group, and `IconButton` inside a capsule likewise. Padding,
gap and unselected buttons stay as before.

#### Scenario: selected first/middle/last in a toolbar capsule
- **WHEN** `toolbarActions` holds 3 buttons and the first (or middle, or last) is `selected`
- **THEN** its resolved corner radius is a pill (not `R.control` 11) and it stays inside the capsule's 3 pt padding
