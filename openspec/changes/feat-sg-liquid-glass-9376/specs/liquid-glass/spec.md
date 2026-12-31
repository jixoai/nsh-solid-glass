# Liquid Glass nsh#9376 spec

## ADDED Requirements

### Requirement: the colour is the tint — no fill over native glass

A native Liquid Glass tier (`interactive`/`material`) MUST set
`backgroundColor: "transparent"` and `borderWidth: 0` on the glass surface and
MUST carry the colour, and the contrast text needs, in `glassTintColor` from the
guide's calibration table. **Owner decision 2026-12-31:** SG is one neutral
black-and-white light/dark theme with no custom accent themes, so the guide's
literal white / black / dark-surface rgba tints are allowed in
`src/sg/kit/liquid.tsx`; the dark surface tint uses `token("background")`, the
coloured tones `token("destructive")`, and ink, fallbacks and rings stay
token-driven (no literal hex). `liquid` tint MUST NOT exceed 0.8 alpha
except the single main action (`LiquidButton tone="primary"`), which MUST be at
most 0.9.

#### Scenario: native button
- **WHEN** `liquidControl({ tier: "interactive" })` is called
- **THEN** `backgroundColor === "transparent"`, `borderWidth === 0`, `glassTintColor` is a token-derived rgba/color-mix at ≤ 0.8, and the fallback tiers keep their token fill + blur

#### Scenario: main action
- **WHEN** `LiquidButton tone="primary"` on a native tier
- **THEN** its `glassTintColor` is ≤ 0.9 (≈0.88) and its background stays transparent

### Requirement: a glass surface carries its own edge

A native glass surface MUST draw one 0.5 px hairline and one soft shadow
(`0 6px 20px` at about 0.10 in light, 0.42 in dark); in dark mode the light
line is an `inset` (an outer light line refracts into bright smears).

#### Scenario: menu popup keeps its edge
- **WHEN** `liquidPopover({ tier: "interactive" })` is called in light and dark
- **THEN** its `boxShadow` contains a 0.5 px hairline and a `6px 20px` soft shadow, with the light line `inset` in dark

### Requirement: copy uses "regular" under text; interactive glass on the pressable view, disabled plain

The default material MUST be `regular`; `clear` stays an explicit opt-in for
controlled backdrops. `"regular interactive"` MUST be used only while the
control is enabled and sits on the pressable view; a disabled control uses plain
`regular`.

#### Scenario: disabled control
- **WHEN** a native-tier `LiquidButton` is `disabled`
- **THEN** its `glassEffect` is `"regular"` (no `interactive`)

### Requirement: glass tint calibration table (light / dark)

The native glass tint MUST follow the guide's starting alphas: menu/toast 0.34
of white (light) / 0.42 of the dark surface (dark); composer/bar 0.32 / 0.58
(0.50 / 0.64 while typing); quiet button 0.56 / 0.08; coloured button 0.20 /
0.26; coloured pill with a white label 0.78 / 0.72; main action pure black in
light / white in dark 0.88. Tints follow the table (the guide's white / black /
dark-surface values; Owner decision 2026-12-31 allows those literals in
`liquid.tsx`) — never a hex literal.

#### Scenario: quiet button tint
- **WHEN** `liquidControl` renders the quiet glass button in light / dark
- **THEN** its `glassTintColor` alpha is 0.56 (light) / 0.08 (dark) of the white/foreground token

### Requirement: no glass as large as the window or a pane, unless the desktop must show (documented exception)

Surfaces smaller than a pane (menus, popovers, dialogs, toasts, buttons, pills,
composer-like controls) follow #9376. A full-window system material is allowed
only where the window is meant to show the desktop; SG's AppShell floating
canvas, NativeShell and SmallWindow keep the macOS `backdrop: "sidebar"`
behindWindow material as that recorded exception, with the frame-rate cost
noted as unmeasured here.

#### Scenario: documented exception
- **WHEN** AGENTS.md / INTEGRATION.md describe the window material
- **THEN** they name nsh#9376's "no glass as large as the window" rule and SG's exception for the desktop-showing window material

### Requirement: the guide's tests are held in the codebase

Exported glass styles MUST be testable per material: liquid = transparent
background + tint ≤ 0.8 (main action ≤ 0.9); blur = `backdropFilter` + fill
≤ 0.8; a menu keeps its hairline and shadow, in both appearances.

#### Scenario: recipe assertions
- **WHEN** the liquid recipe tests run in light and dark
- **THEN** they fail if a fill is reintroduced over native glass, if a tint exceeds the cap, or if the menu loses its hairline/shadow
