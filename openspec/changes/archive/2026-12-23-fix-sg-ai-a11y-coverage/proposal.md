# Change: AI family accessibility, keyboard and reduced-motion coverage (issue #33 Batch 3, slice 2)

## Why

Issue #33 Batch 3 asks for per-component state-matrix, keyboard, accessibility
and reduced-motion coverage. An audit of the AI family (`src/sg/kit/ai.tsx`,
`src/sg/kit/solid-ai.tsx`, `src/sg/kit/effects.tsx`) and its existing tests
(`ai.test.tsx`, `solid-ai.test.tsx`, `effects.test.tsx`) found the interactive
paths were exercised only by pointer presses and the effects reduced-motion
test only asserted that canvases stayed present:

- `Composer`'s Enter-to-send and Shift+Enter newline, its send-vs-stop mark
  label/disabled state while streaming, and keyboard activation of the mark
  were untested.
- `PromptInput`'s Enter/Shift+Enter, disabled field/send state, loading Stop
  mark and its keyboard activation were untested.
- The disclosure parts (`Reasoning`, `Tool`, `StepRow`, `StepGroup`, `Trace`,
  `StackTrace`, `Subagent`, `TurnStatus`) had no assertions on their `button`
  role, `expanded` state, accessible names or keyboard toggling; `TurnStatus`
  without children must stay a plain `status`, not a disclosure.
- `Confirmation`, `AskCard`, `ModelSelector`, `ComposerPick`, `Sources`,
  `Context`, `InlineCitation`, `Questionnaire`, `FileTree`, `Checkpoint`,
  `Suggestion`, `CodeBlockCopyButton`, `AttachmentAction`, `Tag`, `Bubble`
  and `BubbleReactions` had no keyboard or accessible-state coverage.
- Reduced motion for the effects (`Aurora`, `Particles`, `BorderBeam`,
  `SpotlightCard`, `CountUp`, `BlurText`) and the running AI states (running
  `Tool`, uploading `Attachment`, running `Terminal`, `TurnStatus`) was not
  proven as zero frame work; the existing effects test used paused canvases.
- The preview declared only `default` for `Attachment`, `Composer` and
  `PromptInput` although each has a real `error`/`loading`/`disabled` state
  the specimens never rendered.

## What changes

- New live fixture `src/sg/kit/ai-a11y.fixture.tsx` mounting the AI parts with
  a per-section focus tracker and plain-text readouts; new reduced-motion
  fixture `src/sg/kit/ai-a11y-rm.fixture.tsx` mounting unpaused effect canvases
  and the running AI parts.
- New test file `src/sg/kit/ai-a11y.test.tsx` (10 tests): Composer
  Enter/Shift+Enter/send-vs-stop/keyboard mark; PromptInput
  Enter/Shift+Enter/disabled/loading/keyboard Stop; disclosure roles, expanded
  states and keyboard toggles; TurnStatus status vs disclosure; Confirmation
  alert role and keyboard Deny/Approve; ModelSelector and ComposerPick
  triggers; Sources/Context/InlineCitation popovers; Questionnaire and FileTree
  roles and keyboard activation; AskCard/Checkpoint/Suggestion/Copy/Tag/
  Attachment/Bubble keyboard activation; effects and running AI static frames
  under reduced motion versus live frame work.
- Preview honesty (specimens and manifest only; no production `src/sg/**`
  change): `Attachment` declares and renders `error` (destructive edge and
  failure copy), `Composer` declares and renders `loading` (Stop mark and
  stopped readout), `PromptInput` declares and renders `disabled` and
  `loading` (disabled field/send mark, Stop mark and stopped readout), with
  en/zh-CN copy under the existing catalog tree. Panel test asserts the real
  states; gallery matrix is 137 pairs over 54 entries.
- Docs/counts: README ×12 and AGENTS current-state counts move from 492 to 503
  tests in 56 files; catalog stays 132 entries / 270 components / 35 modules.
  Frozen `sg-v2.2.0` migration notes in INTEGRATION are not edited.

## Non-goals

- No public API, component, theme-token or runtime change.
- No new Preview entries, variants or components.
- No version bump or release tag.
- No production `src/sg/**` edit; the audit found no a11y defect that required
  one (see spec for the notes on StepGroup / QuestionnaireChoice names and ModelSelector arrow-key roving).

## Success criteria

- Every new assertion fails if the keyboard path, role, state or reduced-motion
  frame behaviour regresses.
- `nsh check`, `nsh test .` (503 tests in 56 files), `nsh build` and every
  repository gate plus its `--self-test` are green.
- No production `src/sg/**` file changes; probe artifacts are not committed.
