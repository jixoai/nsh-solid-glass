# Contrast follow-ups spec

## Requirement: Link states clear AA
- **WHEN** a `Link` renders in light or dark for tone default, brand or muted
- **THEN** its rest, hover and active inks clear 4.5:1 on background, card and panel.

## Requirement: Demo/kit class strings use accessible tokens
- **WHEN** a demo page or kit class string applies a selected/checked/focus brand or primary utility
- **THEN** the selected/checked state uses the shared glass-state pane with accessible ink (or a recipe the contrast gate measures), focus uses the accessible focus ring/edge, and no raw `selected:text-brand`/`group-selected:text-brand`/`selected:bg-brand`/`focus:border-brand` shape remains; the contrast gate fails if one returns.

## Requirement: Contrast gate covers states and classes
- **WHEN** `node scripts/check-contrast.mjs` runs
- **THEN** it measures Link states, the navigation active icon over the real selected tile, focus-edge contrast and scans class strings; `--self-test` proves each new probe fails on its reverted shape.
