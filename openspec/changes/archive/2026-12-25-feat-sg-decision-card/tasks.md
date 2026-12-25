# Tasks: feat-sg-decision-card

Additive `DecisionCard` protocol on top of `sg-v2.8.0` (first-consumer upstream
ask §2: a server-owned decision card with deadline/pause, typing-pause
self-heal, sensitive free text, 56 pt option rows, batch questions with
independent locks and remaining, skip gating, read-only/conflict/submitting,
extended status and answered receipt).

- [x] `src/sg/kit/decision.tsx`: `DecisionCard` + public types
  `DecisionCardStatus`, `DecisionOption`, `DecisionQuestion`, `DecisionAnswer`,
  `DecisionAnswerRecord`, `DecisionReceipt`, `DecisionCardLabels`,
  `DecisionCardProps`; controlled protocol props, one `Date.now()` 100 ms
  deadline clock (pause freeze, resume continuation, reduced motion counts,
  cleanup, one `onExpire`), typing-pause lifecycle (pause once, resume on
  blur/background/submit/skip/unmount, defer + retry while `adjusting`, forget
  on settle; unmount resume is sent immediately even while `adjusting` — the
  host must treat pause/resume writes as idempotent and ordered; `readOnly`
  stops the clock and hides the countdown/paused badges), 56 pt option rows
  with recommended/disabled/active cursor and focused-row clearing on
  settle/lock,
  sensitive free text through the kit `Input` `masked` + reveal toggle + hint,
  batch independent locks + remaining + per-question testIDs + skip gating,
  readOnly + reason, conflict, submitting, receipt (host-supplied only),
  `open|answered|timeout|cancelled` statuses, labelled `role="group"` root, no
  keymap binding, no auto-focus/auto-select. (Done.)
- [x] Barrel: `src/sg/index.ts` exports `DecisionCard` and its public types;
  `Confirmation` unchanged. (Done.)
- [x] Preview: `ai` entry `DecisionCard` (variants default/sensitive/deadline/
  batch; states default/disabled/loading/error mapped to the real faces;
  hover/focus refused); `DecisionCardSpecimen` in `src/preview/specimens/ai.tsx`;
  `catalog.entry.DecisionCard.*`, `catalog.spec.ai.decision*` and
  `catalog.variant.time` en + zh-CN; `panel.test.tsx` variant/state test;
  `gallery.test.tsx` state matrix pins 58/93/151; `panel.test.tsx` entry count
  136 → 137. (Done.)
- [x] Live tests: `src/sg/kit/decision-card.fixture.tsx` +
  `src/sg/kit/decision-card.test.tsx` (20 tests: option press + receipt;
  sensitive reveal/submit/skip; settle draft clear; deadline countdown/pause/
  resume/expire; reduced-motion countdown; typing-pause defer + retry;
  background + unmount resume vs settled no-call; manual pause/resume; batch
  locks + remaining + skip gating; canSkip=false; readOnly/conflict/submitting;
  receipt subsets + timeout/cancelled; cursor + no Enter approve; a11y roles;
  readOnly stops the countdown with no `onExpire`; `allowFreeText=false`
  renders no input; `onActiveOptionChange` focus entry/exit and settle clear
  for an unmounted focused option; a focused batch option that locks its question reports the cursor leaving; conflict clearing when the prop goes
  `null`). (Done.)
- [x] Contract gate: rule (o) 47 probes + 35 self-test cases → 459 self-checks
  (424 → 459); doc header, AGENTS.md and INTEGRATION.md counts updated.
  (Done.)
- [x] Docs: `AGENTS.md` AI Elements bullet + `DecisionCard` paragraph,
  `INTEGRATION.md` AI elements paragraph + next-release migration note
  (`sg-v2.8.0` pin text and prior-release counts frozen at tag time), `src/preview/README.md`,
  README×12 counts (277/37/137, 643 tests / 70 files), this OpenSpec change.
  State matrix 58/93/151; catalog 137 entries / 277 components / 37 modules.
  (Done.)
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .` (643 tests /
  70 files), every `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass.mjs
  --root .`, `gen-icon-data.mjs --check`, `check-upstream-pin.mjs --local`,
  `nsh build`, `git diff --check`. (Done.)
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); PR #157 opened, reviewed (BLOCK → fix
  `55c4acc` → re-review MERGE with P3 follow-ups `089d95d`), state-honesty audit
  flake fixed in `3f5b9c3`; merged and released in `sg-v2.9.0`. (Done.)
