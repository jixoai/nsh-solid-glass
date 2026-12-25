# Field / OTP cell contrast gate spec (issue #33 Batch 3 visual P2)

## Requirement: the contrast gate measures the field surface
- **WHEN** `node scripts/check-contrast.mjs` runs on the theme
- **THEN** for both schemes and each page surface (`background`, `card`,
  `panel`) it measures `foreground` over the composited `field` pane at 4.5:1,
  `muted-foreground` over the field pane at 4.5:1, and the `focus-line` edge
  over the field pane at 3:1 (mark threshold), plus the OTP cell's
  `foreground` over the composited `card` cell at 4.5:1.
- **WHEN** a token is weakened (a darker light `field`, a weaker light
  `focus-line`, a too-transparent dark `card`)
- **THEN** the gate fails naming the `field` / `cell` subject and the scheme.

## Requirement: the gate's self-test proves the new rows fire
- **WHEN** `node scripts/check-contrast.mjs --self-test` runs
- **THEN** the fixture passes and the three weakened-theme cases fail as
  expected; the printed check count includes them and matches the docs.

## Requirement: no public or theme change
- **WHEN** this change lands
- **THEN** `src/sg/**`, `theme/solid-glass.json`, the motion vocabulary, the
  nsh pin and the release version are unchanged (test/gate-only).
