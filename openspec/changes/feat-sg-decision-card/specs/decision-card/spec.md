# DecisionCard protocol spec

Additive on `sg-v2.8.0`. No existing prop, default, look, testID, keymap binding
or contract changes; `Confirmation`, `AskCard` and `Questionnaire*` are
unchanged.

## ADDED Requirements

### Requirement: Controlled protocol surface

`DecisionCard` SHALL expose a host-owned protocol state and report actions; the
card SHALL never invent a status transition, an answer, a default selection or a
receipt field.

#### Scenario: Single-question option press

- **GIVEN** a `<DecisionCard prompt options onSelectOption>` with a `disabled`
  option and a `recommended` option
- **WHEN** a press lands on an enabled option
- **THEN** `onSelectOption(optionId, null)` is called once, the option rows are
  56 pt `role="button"` targets, the recommended row shows its `Recommended`
  badge, and a press on the disabled option rejects with
  `ERR_NSH_TEST_DISABLED`.

#### Scenario: Receipt only from host fields

- **GIVEN** `status="answered"` with a `receipt` carrying only `answerSummary`
- **WHEN** the card mounts
- **THEN** only `-receipt-answer` renders; `-receipt-by` / `-receipt-at` /
  `-receipt-irreversible` are absent; an answered card with no receipt fields
  renders no receipt block.

### Requirement: Deadline countdown and pause/resume

The countdown SHALL run on one `Date.now()`-based 100 ms clock; `paused` freezes
the remaining time (`deadline - pausedAt`, else the last observed remaining) and
resume continues from it; reduced motion still counts; `onExpire` fires once
per deadline; the timer is cleaned up on unmount.

#### Scenario: Countdown, freeze, resume and one expiry

- **GIVEN** a card with a 5 s `deadline`, `canAdjust` and `onAdjustDeadline`
- **WHEN** 1 s passes, the built-in pause control is pressed (the host sets
  `paused`/`pausedAt`), the clock advances past the original deadline, then
  resume extends the deadline, then 5 s pass
- **THEN** the `-time-left` badge reads 5 s → 4 s, freezes while paused (no
  expiry), continues after resume, and `onExpire` fires exactly once with the
  status moved to `"timeout"` by the host.

#### Scenario: Reduced motion still counts

- **GIVEN** `reducedMotion: true`
- **WHEN** the deadlined card mounts and the clock reaches zero
- **THEN** the countdown still runs and `onExpire` fires once.

#### Scenario: readOnly stops the clock

- **GIVEN** a card with a `deadline` and `readOnly` true while `status` is
  `"open"`
- **WHEN** the clock advances past the deadline
- **THEN** no countdown badge or paused badge renders, no tick runs and
  `onExpire` is never called.

### Requirement: Typing-pause self-heal

With `pauseOnTyping` and `onAdjustDeadline` (and `canAdjust !== false`), the
card SHALL pause once on the first free-text input change and resume on blur,
app background, submit, skip and unmount — only for the pause it owns — defer
and retry a write while `adjusting` is true, and forget the pause on settle
with no resume write.

#### Scenario: Pause once, defer and retry while a write is in flight

- **GIVEN** a host whose `onAdjustDeadline` sets `adjusting` until the test
  settles it
- **WHEN** the reader types into the free-text field (one pause write stays in
  flight) and then moves focus elsewhere (blur)
- **THEN** the pause is requested once; the resume is deferred while
  `adjusting` is true; when the pause write settles the deferred resume runs
  once; settling it clears the pause with no further call.

#### Scenario: Background and unmount resume; settled unmount calls nothing

- **GIVEN** an open card that owns a typing pause
- **WHEN** `setLifecycle("background")` runs, or the card unmounts
- **THEN** `onAdjustDeadline("resume")` is called once. For a card settled to
  `cancelled` while still owning the pause (a host-side settle that keeps
  focus), unmount calls nothing and the pause was forgotten on settle. An
  unmount resume is sent immediately even if a pause write is still in flight
  (`adjusting` is not awaited); the host must treat pause/resume writes as
  idempotent and ordered.

### Requirement: Sensitive free text

`sensitive` SHALL mask free text through the kit `Input`'s `masked` prop with an
eye/eye-off reveal toggle (`-sensitive-toggle`, `showSensitive`/`hideSensitive`
labels) and a hint line; drafts and reveal state clear when the card settles.

#### Scenario: Reveal and submit

- **GIVEN** a sensitive card with `allowFreeText`
- **WHEN** the reader types, presses the reveal toggle and submits through the
  input
- **THEN** the toggle's accessible label flips between `Show answer` and
  `Hide answer` and reports `selected`; `onSensitiveRevealChange` fires; the
  submit reports `{ questionId: null, kind: "text", text }`; after the host
  settles the card the input and draft are gone.

### Requirement: Batch questions, locks, remaining and skip gating

Batch mode SHALL take `questions` and controlled `answers`; each locked question
shows its answer and does not render its options/input; other questions remain
answerable; the header shows `-remaining` (unanswered count); skip requires
`skipAllowed`, `canSkip` and an `onSkip` handler.

#### Scenario: Independent locks and remaining count

- **GIVEN** a batch card with the first question answered in `answers` and
  `canSkip` true; the third question `skipAllowed`
- **WHEN** the reader skips the third question and submits free text on the
  second
- **THEN** each answer locks independently (`-answer-<id>` with a tag),
  `-remaining` counts 2 → 1 → 0, only the third question renders a skip action,
  and submitting the last question moves `status` to `"answered"`.

#### Scenario: Server capability refuses skip

- **GIVEN** `skipAllowed` true and `canSkip={false}`
- **WHEN** the card renders
- **THEN** no skip action renders and a skip is never reported.

### Requirement: Protocol faces and accessibility

The root SHALL be a labelled `role="group"` named from `accessibilityLabel ??
title`; the conflict block SHALL be the only `role="alert"`; `readOnly` shows a
notice with `readOnlyReason` and disables option rows; `submitting` shows a busy
polite status and a busy root; no keymap binding is installed, no option is
auto-focused or auto-selected; `timeout`/`cancelled` show their labelled
`role="status"` badges; a host `activeOptionId` draws the cursor marker and
`selected` state without selecting.

#### Scenario: No global approve key

- **GIVEN** the card mounted with options
- **WHEN** focus is outside the card and Enter is pressed
- **THEN** nothing is selected and no action is reported.

#### Scenario: Focus reporting clears when a focused row unmounts

- **GIVEN** an option row holds focus and the host settles the card (or locks
  the question)
- **WHEN** the row unmounts without a blur
- **THEN** `onActiveOptionChange(null, questionId)` is reported once.

#### Scenario: Faces are honest

- **GIVEN** `readOnly` with a reason, `conflict` copy, `submitting` true
- **WHEN** the card mounts
- **THEN** read-only renders its notice + reason and disabled rows, conflict
  renders `role="alert"` with the copy, submitting renders the busy status and
  `accessibilityState.busy`.
