# Change: Solid Glass `DecisionCard` protocol

Additive public surface on top of `sg-v2.8.0`: a new 37th public module
`src/sg/kit/decision.tsx` exporting `DecisionCard` (with public types
`DecisionCardStatus`, `DecisionOption`, `DecisionQuestion`, `DecisionAnswer`,
`DecisionAnswerRecord`, `DecisionReceipt`, `DecisionCardLabels`,
`DecisionCardProps`). The change is additive; `Confirmation`, `AskCard`, the
`Questionnaire*` family, the public barrel's existing exports, every theme and
motion token and the nsh `0.11.0` pin are unchanged. Merged via PR #157 and released in `sg-v2.9.0`.

## Why

A consumer app's server-owned approval/question protocol cannot be expressed by
the kit's existing decision surfaces: `Confirmation` (`pending`/`approved`/
`denied` with approve/deny buttons), `AskCard` (a question string and plain
option chips) and `Questionnaire*` (static radio/checkbox steps) have no
deadline countdown, no pause/resume or typing-pause self-heal, no sensitive
masked free text with a reveal toggle, no 56 pt action rows with
descriptions/recommended/disabled markers, no batch questions with independent
answer locks and a remaining count, no skip capability gating, no read-only with
a reason, inline conflict refusal, submitting busy face, extended
`open | answered | timeout | cancelled` status, or answered receipt. The ask
(upstream request §2) needs a protocol card whose state is host-owned (the
server owns status, deadline, paused, answers, submitting, conflict, readOnly
and the receipt) while the kit renders it truthfully and reports actions. A new
component avoids changing `Confirmation`'s contract and upstream parity metrics.

## What changes

- **`DecisionCard` (`src/sg/kit/decision.tsx`, exported from the barrel):** a
  controlled protocol card. The host owns `status?: DecisionCardStatus`
  (`"open" | "answered" | "timeout" | "cancelled"` — `Confirmation`'s
  `pending`/`approved`/`denied` stays its own union), single-question
  `prompt`/`options`/`allowFreeText`/`skipAllowed` or batch `questions` +
  `answers`, `readOnly`/`readOnlyReason`, `conflict`, `submitting`, `receipt`
  (`answerSummary`/`answeredBy`/`answeredAt`/`irreversibleNote` — only
  host-supplied fields render), `canSkip`, `activeOptionId`/
  `onActiveOptionChange`, and the deadline fields `deadline` (epoch ms),
  `paused`/`pausedAt`, `adjusting`, `canAdjust`, `onAdjustDeadline`,
  `onExpire`, `deadlineLabel`, `deadlineControl`, `pauseOnTyping`, `sensitive`.
  Actions: `onSelectOption(optionId, questionId)`, `onSubmit(answer)`,
  `onSkip(questionId)`, `onSensitiveRevealChange(revealed, questionId)`,
  `onAdjustDeadline(mode)`, `onExpire()`. Copy is `labels?:
  Partial<DecisionCardLabels>` with English defaults.
- **Deadline clock:** one `Date.now()`-based 100 ms interval drives the
  `-time-left` `role="timer"` badge and the remaining count; `paused` freezes
  remaining time (`deadline - pausedAt`, else the last observed remaining) and
  resume continues from it; reduced motion still counts; `readOnly` stops the
  clock (no tick, no `onExpire`) and hides the countdown and paused badges;
  cleanup stops the timer; `onExpire` fires once per deadline.
- **Typing-pause self-heal (`pauseOnTyping` + `onAdjustDeadline`):** the first
  free-text change requests `"pause"` once per typing session; blur, app
  background, submit, skip and unmount of an open card that still owns the pause
  request `"resume"`; requests while `adjusting` defer and retry when the write
  settles; settling (`status` leaves open or readOnly) forgets the pause with no
  resume write. An unmount resume is sent immediately even if a pause write is
  still in flight — the host must treat pause/resume writes as idempotent and
  ordered.
- **Options + free text:** 56 pt `role="button"` rows with `description`,
  `recommended` badge and `disabled` refusal; single-question and per-question
  free text through the kit `Input`, `sensitive` masked with an eye/eye-off
  reveal toggle and a hint line; drafts and reveal clear on settle.
- **Batch:** `questions` lock independently from the controlled `answers` map;
  each locked question shows its answer and tag while the others stay
  answerable; header `-remaining` counts unanswered questions; skip requires
  `skipAllowed` AND `canSkip` AND `onSkip`.
- **Accessibility/default deny:** labelled `role="group"` root (not an
  alertdialog; the conflict is the only `role="alert"`), no keymap binding (no
  global Enter/Return/Space approve), no auto-focus and no auto-selection; a
  host keyboard cursor highlights without selecting, and a focused option row
  that unmounts on settle/readOnly/question lock emits `onActiveOptionChange(null,
  questionId)`.
- **Preview:** `ai` entry `DecisionCard` (covers `["DecisionCard"]`; variants
  default/sensitive/deadline/batch; states default/disabled/loading/error mapped
  onto the real protocol faces readOnly + reason / submitting / conflict;
  hover/focus refused) with `catalog.entry.DecisionCard.*`,
  `catalog.spec.ai.decision*` and `catalog.variant.time` en/zh-CN copy; the
  answered receipt is reactive (an option press settles the card and the
  receipt renders, asserted by the panel test).
- **Tests / gates / docs:** `decision-card.fixture.tsx` +
  `decision-card.test.tsx` (20 live tests) and one Preview panel test; contract
  gate rule (o) 47 probes + 35 self-test cases (424 → 459 self-checks);
  `AGENTS.md`, `INTEGRATION.md` (AI elements paragraph + next-release migration
  note; `sg-v2.8.0` pin text and prior-release counts stay frozen at tag time),
  `src/preview/README.md` and README×12 counts (277/37/137, 643 tests / 70
  files); state matrix 58/93/151.

## Limits

- The countdown is a host-owned protocol field: no server clock sync; the
  host supplies `deadline`/`paused`/`pausedAt` and moves `status` on expiry.
- Unmount-resume cleanup is proven headless; a real device app kill is the
  platform's and cannot be observed by the component. An unmount resume is sent
  immediately even if a pause write is still in flight (`adjusting` is not
  awaited), so the host must treat pause/resume writes as idempotent and
  ordered.
- Physical keyboard/IME hosting is the runtime's; no new theme or motion token.
