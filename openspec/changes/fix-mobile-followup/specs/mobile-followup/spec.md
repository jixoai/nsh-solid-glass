# mobile-followup Specification Delta

## ADDED Requirements

### Requirement: The phone bar keeps the page title
At drawer widths the bar SHALL show the brand mark only, so the page title is
not truncated by the brand name; the drawer still names the app when open.

#### Scenario: Long showcase title at 320
- **WHEN** `Showcase · Downloads` is open at 320 pt
- **THEN** the bar's brand node is the 24 pt mark and the title keeps its name

### Requirement: Narrow rows stack instead of squeezing
Fixed label columns and meta rows SHALL stack at phone width so a body text is
never reduced to a few characters per line. The Detail install path SHALL stay
on one line with a middle ellipsis.

#### Scenario: Detail install path at 320
- **WHEN** the Detail page's Overview tab is open at 320 pt
- **THEN** the path is one clamped line and the label sits above it

#### Scenario: Coverage and Platform rows at 320
- **WHEN** Coverage's shell rows or a Platform fact's evidence row renders at 320 pt
- **THEN** the label/evidence and its body stack with full-width text

### Requirement: A phone diff opens unified
`DiffView` SHALL open unified below 520 pt and hide the split/unified control;
hunk actions SHALL keep their accessible labels while dropping their text.

#### Scenario: Editors at 320
- **WHEN** the Editors page is open at 320 pt
- **THEN** the diff is unified and the `Split` control is absent

### Requirement: Side safe areas inset both public layouts
`AppShell` and `NativeShell` SHALL apply `safeAreaInsets().left` / `.right` to
the rail or sidebar, title bar, content column, status dock and mobile nav, so a
landscape notch never covers controls or text.

#### Scenario: iOS landscape
- **WHEN** either layout renders at 844 × 390 with 47 pt left/right insets
- **THEN** the content starts after the widened rail and the page column ends
  before the right inset
