# Change: measure the field / OTP cell contrast in the contrast gate

Test/gate-only change on top of `sg-v2.9.1` closing the last open visual P2 of
issue #33 Batch 3 ("OTP 暗色 Contrast 复验" — OTP dark contrast re-verification).
The contrast gate (`scripts/check-contrast.mjs`) measures badges, buttons,
links, HUD surfaces and menu rows, but not the `field` pane that `GlassField`,
`Input`, `Textarea`, `Select`, `OtpInput` cells and `ShortcutInput` sit on:
`OtpInput` draws its cell text in `foreground` over `bg-field` with a
`focus:border-focus-line`, and nothing proved those ratios hold in both colour
schemes on every page surface. The change adds the rows (measured from the
theme tokens, no hard-coded colour) and self-test negatives that fire when the
tokens are weakened. Merged via PR #159 and released in `sg-v2.9.2`.

## Why

Batch 3's visual P2 list recorded "OTP 暗色 Contrast 复验" as open; earlier
slices verified Preview state honesty and per-component a11y coverage but no
gate measured text, muted text or the focus edge on the `field` surface. The
kit's headless tests prove behaviour, not luminance, so a token drift (e.g. a
darker `field` or a weaker `focus-line`) could silently drop the OTP cells,
field labels or focus edge below AA. Measuring them in the contrast gate turns
the re-verification into a CI-checked fact.

## What changes

- **`scripts/check-contrast.mjs`:** inside `measure()` (both schemes, on
  `background`, `card` and `panel`), add rows for the **field / OTP cell**
  composition: `field` token composited over the surface (the `GlassField`
  pane and an `OtpInput` cell resting on a card), then
  `field foreground` (4.5:1), `field muted` (4.5:1) and `field focus edge`
  (`focus-line` over the field pane, 3:1 mark threshold). The existing
  `Focus edge` row stays. Document the new rows in the header comment.
- **Self-tests:** add cases proving the rows fire — a darkened light `field`
  token fails `field foreground`/`field muted`; a weakened light `focus-line`
  (0.20 alpha) fails `field focus edge`; a too-transparent dark `card`
  (used as the cell backing) fails `cell foreground`; a valid fixture passes.
  The printed total updates truthfully.
- **Docs:** `AGENTS.md` contrast-gate bullet names the field/OTP cell rows and
  the new self-test count; `INTEGRATION.md` adds the next-release migration
  note and updates the current-tree contrast mention if present; the #33
  comment at release records the re-verification result.

No public API, component, theme token, motion, runtime or version change.

## Measured values at `sg-v2.9.1` (theme tokens, from `check-contrast.mjs` helpers)

- light: field foreground 17.80 / 18.50 / 18.26 (background / card / panel),
  field muted 6.26 / 6.51 / 6.42, field focus edge 3.36 / 3.39 / 3.38.
- dark: field foreground 16.37 / 13.59 / 14.51, field muted 6.89 / 5.72 / 6.11,
  field focus edge 3.80 / 3.58 / 3.67.
- OTP cell (`bg-card` resting on the page): foreground 17.18 light / 16.09 dark.

All clear AA as text (4.5:1) and the focus edge clears the 3:1 mark threshold.
