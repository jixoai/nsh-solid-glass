# accessible-tone-ink Specification Delta

## ADDED Requirements

### Requirement: Semantic tone ink clears WCAG AA

`success`, `warning` (`status-interrupted`) and `destructive` text and meaningful marks SHALL use `toneInk()`,
mixing the tone token with `foreground` in OKLab so light and dark schemes adapt automatically. On their tinted
surfaces, across `background`, `card` and `panel`, contrast SHALL be at least 4.5:1 in both schemes.

#### Scenario: Badge tones

- **WHEN** a `Badge` renders `success`, `warning` or `destructive` in light or dark
- **THEN** its label, dot and icon use `toneInk()` and measured contrast is ≥ 4.5:1.

### Requirement: Destructive action states stay readable

A destructive `Button`/`IconButton` SHALL use `toneInk()` at rest, an 18% same-hue destructive tint on hover
(instead of neutral `glass-state`), foreground ink while `selected`, and a pressed state that keeps contrast
≥ 4.5:1. The solid destructive footer action SHALL meet AA at rest, hover and active.

#### Scenario: Hover and press

- **WHEN** a destructive action is hovered or pressed in light or dark on any surface
- **THEN** measured contrast stays ≥ 4.5:1 in both schemes.

### Requirement: Quantified contrast gate

`scripts/check-contrast.mjs` SHALL read tokens from `theme/solid-glass.json`, recompute OKLCH→sRGB and WCAG
contrast for the recipes, verify source files still call `toneInk()`, support `--self-test` and `--report`, and run
in CI.
