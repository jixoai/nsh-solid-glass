# native-workspace Specification Delta

## ADDED Requirements

### Requirement: NativeShell fill content mode

`NativeShell` SHALL accept `contentMode: "scroll" | "fill"` (default `"scroll"`). In `"fill"` mode it SHALL omit
the outer `Scroll`, default padding and max-width cap, and SHALL let children fill the remaining content height
between the toolbar and `statusBar`/mobile nav, preserving safe-area padding and page transitions.

#### Scenario: Three-column workspace

- **WHEN** `contentMode="fill"` renders a child column layout with its own scroll views
- **THEN** no `native-shell-scroll` exists, the fill region and child fill the content height, and `statusBar`
  still reserves its row.

### Requirement: Secondary navigation column

`NativeShell` SHALL accept optional `secondaryNav` (`items` with `id`/`title`/optional `icon`/`count`/`badge`/
`detail`/`disabled`, `activeId`, `onNavigate`, optional `title`/`accessibilityLabel`/`width`/`header`). On
non-mobile modes it SHALL render an independent scrollable second column between the primary sidebar and content,
including when the primary rail is collapsed; on phones it SHALL be omitted. Selection changes SHALL call
`onNavigate` without altering the primary `activeId` page stack.

#### Scenario: Settings sections

- **WHEN** a secondary item is pressed
- **THEN** `onNavigate` receives its id, the secondary selected state moves, and the primary page transition is
  unchanged.

### Requirement: Appearance change callback

Both `NativeShell` and `AppShell` SHALL accept `onAppearanceChange?: (scheme: "light" | "dark") => void`, invoked
after the built-in appearance toggle switches (still calling `setColorScheme`). Default appearance behaviour SHALL
remain unchanged; `appearanceToggle={false}` remains available for custom controls.

### Requirement: Window documentation for consumers

`INTEGRATION.md` SHALL show `"window": { "transparent": true }` and hidden `titleBar` height 44 for consumers,
recommend leaving `titleBar.controlsOffset` unset with the layouts, and include a neutral NativeShell consumer
example covering `contentMode="fill"`, `secondaryNav` and `onAppearanceChange`.
