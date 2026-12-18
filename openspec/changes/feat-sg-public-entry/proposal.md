# Proposal: stable public sg entry, integration contract, and corners follow-ups

Refs #17 (cross-repo contract for fde2e-void / Keel), #18 (corners review P2s).

## Why

fde2e-void and Keel are switching their UI libraries to nsh-solid-glass and need a stable, versioned public
surface. Today the public layer is a set of files (`src/sg/**` + `theme/solid-glass.json`) with no barrel, no
integration doc and no tag; the corners review also left two small P2 items (duplicate `borderCurve` beside
`corners()`, gate robustness/visual wording).

## What changes

- Add `src/sg/index.ts` as the single public barrel (ui primitives, materials, Icon/IconName, progressive-blur,
  window helpers) with a small barrel test; document that `src/pages/**` and `src/shell/**` are demo-only.
- Add `INTEGRATION.md`: consumption via git submodule + thin local barrel, `nsh.json` theme wiring, theme overrides
  for brand tokens, platform matrix incl. TUI/GPUI caveats, pin/tag/version policy, migration slices, consumer
  smoke/requirements. Mirrors issue #17.
- Fix corners P2s: remove duplicate `borderCurve` beside `corners()` in `Platform.tsx`/`Layout.tsx`; harden
  `scripts/check-corners.mjs` (template/conditional/multiline class cases, `borderTopLeftRadius` etc., comments,
  self-test probes) and document the web fit-rule/pill nuance in AGENTS/README.
- Archive `feat-default-continuous-corners` after delivery; tag `sg-v1.0.0` on the merged commit for consumers.

## Success criteria

- `nsh check`, `nsh test`, `nsh build`, `check-neutrality`, `check-corners` (+ self-test) green; red path for the
  hardened gate still fails.
- Barrel imports typecheck and are covered by a test; INTEGRATION.md matches issue #17; tag `sg-v1.0.0` pushed.
