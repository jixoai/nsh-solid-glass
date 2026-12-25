# Tasks: fix-sg-confirm-dialog-initial-focus

Merged via PR #158 and released in `sg-v2.9.1` (archived).

`ConfirmDialog` initial focus on the safe action (Cancel), not the header
Close button — the #33 recorded limitation from `sg-v2.3.0`. Additive patch;
`Dialog`/`Sheet` unchanged; no theme/motion/runtime/version change. Released
in the next tag (sg-v2.10.0 or patch).

- [x] `src/sg/kit/overlays.tsx`: `OverlayButton` accepts optional `ref`
  forwarded to the base `Button`; `ConfirmDialog` keeps a cancel ref and a
  focus effect keyed on the `props.open` open transition (microtask after open,
  dialog still open, does not steal focus on later re-renders); Escape /
  header Close / backdrop / Cancel all cancel once; Confirm still confirms;
  `Dialog`, `Sheet`, `AlertDialog` unchanged.
- [x] Tests: update `src/sg/kit/overlay-a11y.test.tsx` ConfirmDialog test to
  the new first focus (Space cancels; Tab once → Confirm → Space confirms;
  Escape cancels; re-open focuses Cancel again; header Close cancels);
  `overlays.test.tsx` unaffected or extended if needed.
- [x] Contract gate: `scripts/check-kit-contracts.mjs` probe + self-test
  negatives (ref forwarding, open-transition focus effect, no `autoFocus`
  false bypass), self-check count bump documented.
- [x] Docs: `AGENTS.md` kit bullet note, `INTEGRATION.md` next-release
  migration note (historical `sg-v2.3.0` limitation kept frozen), `/33`
  comment at release.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .` (643 tests in 70 files, all passed),
  `nsh build`, all `scripts/check-*.mjs` (+ `--self-test` 474), `lint-solid-glass --root .`,
  `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check` — all clean.
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push branch; wait for CI (head
  af7df84 + P3 follow-up commit; CI run 51751528325 passed).
