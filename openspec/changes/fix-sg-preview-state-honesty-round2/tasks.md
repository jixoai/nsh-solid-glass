# Tasks: fix-sg-preview-state-honesty-round2

Preview state honesty round 2 (issue #33 Batch 3): audit all declared
non-default states and guard them against regressions. Demo/test only; no
public API, theme, motion, runtime or version change. PR #152 opened (awaiting
review/merge; merge/release items are outside this change's scope).

- [x] Audit tool: `PreviewStates.fixture.tsx` cell wrapper
  `preview-state-spec-<entry>-<state>` + headless comparison of each
  non-default `(entry, state)` cell (55 entries / 142 cells / 87 non-default
  pairs) against `state=default` through text (accessibility names), semantics,
  keyed views, node types, layout geometry and resolved view styles
  (`app.viewStyle`) with a manual clock. Result: 87 pairs; 73 by text, 67 by
  semantics, 24 by style, 6 by keyed views, 30 by node types, 81 by layout;
  2 identical/dishonest (`Textarea.empty`, `InlineConfirm.focus`).
- [x] Fix `Textarea.empty`: `TEXTAREA_VARIANTS` orders `filled` first so the
  default renders filled sample text and `state=empty` clears it.
- [x] Fix `InlineConfirm.focus`: the focus cell's readout uses
  `catalog.spec.hud.confirmFocusNote` (en + zh-CN) instead of the default-deny
  copy; the `initialFocus="confirm"` behavior is real — covered at kit level
  by `src/sg/kit/hud.test.tsx` (`src/sg/kit/hud-options.fixture.tsx`, around
  line 371: default Enter denies, `initialFocus="confirm"` Enter allows) and
  at Preview level by the real Preview panel probe in `gallery.test.tsx`
  (default Enter denies on Cancel, focus Enter allows on Allow).
- [x] Harden measurable signals: `Button` primary hover uses `opacity: 0.94`
  (kit parity); Button wrapper gains `testID="preview-button-ring"` so the
  focus ring is style-measurable; `preview-button-ring` shadow differs on
  `focus`, equals default on `hover`.
- [x] Regression guard in `src/preview/gallery.test.tsx`:
  `gallery: every declared non-default state measurably changes its specimen (honesty audit)`
  (pinned matrix: exact equality on 87 pairs / 55 entries; update when the
  manifest states change, names any identical pair) and
  `gallery: state readouts match the rendered state (focus ring, filled textarea, InlineConfirm focus)`
  (focus ring, error edge, filled textarea vs empty, InlineConfirm focus copy
  and the real Preview panel's Enter behavior). Style lookups are symmetric:
  an unreadable default or state style is reported by name, never counted as a
  difference. Negative-tested: reverting `InlineConfirm`'s copy fails the audit
  with `InlineConfirm.focus: identical to default …`; reverting the Textarea
  variant order fails with `Textarea.empty: identical to default …`.
- [x] Docs: `AGENTS.md` Components Preview bullet; `INTEGRATION.md`
  next-release migration note; `src/preview/README.md` state honesty section;
  README ×12 test counts 589 → 591 tests / 64 files; gallery count comment
  kept at 142 state cells (87 non-default pairs) over 55 entries.
- [x] OpenSpec: proposal with the audit result table, spec, tasks (this file).
- [x] Review follow-ups: symmetric style lookups with unreadable ids reported
  and only readable default-anchored diffs counted; structural `AccessNode`
  typing and null-guarded selectors (a null result becomes a report entry);
  real Preview panel InlineConfirm Enter probe; `Button` primary transition
  includes `opacity`; pinned-matrix wording; in-tag counts restored to 589;
  PR #152 noted in tasks.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .` (591 tests
  in 64 files), `nsh build`, all `scripts/check-*.mjs` (+ `--self-test`),
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `check-upstream-pin.mjs --local`, `git diff --check`.
- [x] Commit explicit paths with the release marker; push branch
  `fix/sg-preview-state-honesty-round2`; PR #152 opened (awaiting
  review/merge); no tag.

## Limits

- Style-only signals are compared as resolved values from the headless
  `viewStyle` camera (not pixels); a visual change that leaves text, semantics,
  keyed views, node types, layout and resolved styles equal would not be
  caught. Every current pair changes at least one of those axes.
- `Input`/`Textarea` `autoFocus` focus edges live in the panel (one specimen
  mount owns the keyboard focus); the bulk fixture's focus cells are proven by
  their readout and by the panel behavior, not by a concurrent focus edge.
- The bulk state matrix also mounts overlay cells open (`Dialog` empty/error,
  `Combobox` loading) that hold the keyboard, so Enter cannot be probed reliably
  in the bulk fixture; the InlineConfirm Enter behavior is probed in the real
  Preview panel (`../../App.tsx`, one specimen at a time) and at kit level in
  `src/sg/kit/hud.test.tsx`.
