# Tasks: fix-sg-field-contrast-gate

Merged via PR #159 and released in `sg-v2.9.2` (archived).

Measure the `field` / OTP cell contrast in `scripts/check-contrast.mjs`
(issue #33 Batch 3 visual P2 "OTP dark contrast re-verification"). Gate/test
and docs only; no public API, theme, motion, runtime or version change.

- [x] `scripts/check-contrast.mjs`: inside `measure()`, per scheme and page
  surface, add rows `field foreground` (4.5:1), `field muted` (4.5:1),
  `field focus edge` (3:1) over the composited `field` pane, and the OTP cell
  `cell foreground` (4.5:1) over the composited `card` cell; update the header
  comment.
- [x] Self-tests: valid fixture has no `field`/`cell` problems; darkened light
  `field` fails; weakened light `focus-line` fails `field focus edge`;
  too-transparent dark `card` fails `cell foreground`; update the total
  (80 → 85 checks passed).
- [x] Docs: `AGENTS.md` contrast-gate bullet (new rows + self-test count) and
  `INTEGRATION.md` next-release migration note (frozen historical counts stay
  frozen).
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`, `nsh build`,
  every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `fix/sg-field-contrast-gate`.
