# Change: accessible brand and running-status ink

## Why

Issue #56 (follow-up to #53): `toneInk()` covers success/warning/destructive, but `token("brand")` and `status-running`
are still used raw for text/meaningful marks and fall below WCAG thresholds on light surfaces:

- `token("brand")`: `Link tone="brand"`, navigation active icons, `Toast` info icon (≈2.65:1), `Alert` info icon (≈2.13:1),
  AI source/prompt accents, file "renamed" mark.
- `status-running` gray: `Dot` busy, AI running text/spinner (below 4.5:1 as text).

## What Changes

- Extend the semantic ink helper in the public layer (`src/sg/materials.ts`, e.g. `toneInk()` or a shared accessible-ink
  helper) to derive accessible `brand` and `status-running` inks that preserve the hue in light and dark.
- Route the listed text/meaningful-icon uses through the helper; keep decorative surfaces unchanged.
- Extend `scripts/check-contrast.mjs` probes + self-test to cover the new ink pairs at WCAG AA (4.5:1 text; 3:1
  meaningful graphics), on background/card/panel surfaces in both schemes.
- Update tests/docs; capture light/dark evidence.

## Non-goals

- Changing `theme/solid-glass.json` (upstream hash pin), artworks, or unrelated palettes.
- The three-tone #53 scope (already shipped in v1.4.0).

## Impact

- `src/sg/materials.ts`, affected public components/pages, `scripts/check-contrast.mjs`, tests/docs; visual contrast
  improves, APIs unchanged.
