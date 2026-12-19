# kit-feedback Specification Delta

## ADDED Requirements

### Requirement: Own release version is visible
Both demo shells SHALL show the Solid Glass release version (`SG_VERSION`) beside the nsh runtime version, and `nsh.json` SHALL carry the same version. A lint gate SHALL verify the version source, manifest and shell chips.

#### Scenario: Header shows both versions

- **WHEN** the app renders any page
- **THEN** the header shows `Solid Glass v1.3.0` and `NSH 0.10.1`

### Requirement: Progress animates steps by default
`GlassProgress` SHALL keep its indicator full width and animate a left-origin `scaleX` transform on value changes using shared `motion()` timing, while keeping the runtime accessibility value.

#### Scenario: Value steps smoothly

- **WHEN** a determinate progress value changes
- **THEN** the accessible value updates and the indicator scales from the left instead of snapping layout width

### Requirement: Toast placements cover every edge
`ToastViewport` SHALL place toasts at every `ToastPlacement`, including `leftCenter` and `rightCenter`, and SHALL expose placement controls in the Kit and Preview demos.

#### Scenario: Side-centre placements align to their edge

- **WHEN** a toast uses `leftCenter` or `rightCenter`
- **THEN** it sits at the named horizontal edge and is vertically centred in its container

### Requirement: Theme-aware tables and reference avatar group
Data-table headers SHALL use explicit theme tokens so they adapt between light and dark. `AvatarGroup` SHALL use a surface-coloured ring frame matching the reference and overlap avatars by 25%.

#### Scenario: Light and dark header colours differ

- **WHEN** the theme changes between light and dark
- **THEN** the table header text colour follows `muted-foreground`

### Requirement: Symmetric component padding and motion page
`FluidHighlight` SHALL have equal padding on all four sides. Motion SHALL live on its own page under Primitives instead of inside Component Kit.

#### Scenario: Motion is reachable from Primitives

- **WHEN** the user opens the Motion page from the rail
- **THEN** the four motion components and the shared timing introduction render outside Component Kit
