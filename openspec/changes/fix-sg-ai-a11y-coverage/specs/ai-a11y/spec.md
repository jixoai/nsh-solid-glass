# AI family accessibility, keyboard and reduced-motion spec (issue #33 Batch 3, slice 2)

## Requirement: Composer and PromptInput keyboard contract
- **WHEN** the `Composer` input has text and the user presses Enter
  **THEN** the composer submits once and clears its value.
- **WHEN** the user presses Shift+Enter in the `Composer` or `PromptInput`
  multiline input
  **THEN** a newline is inserted and nothing is submitted.
- **WHEN** the `Composer` has nothing to send
  **THEN** its send mark is a `button` named by `sendLabel`, reports
  `disabled`, and no Stop mark is present.
- **WHEN** the `Composer` runs a turn with nothing to send
  **THEN** the mark becomes a `button` named by `stopLabel`, reports enabled,
  the send mark is gone, and Space on the focused mark calls `onStop` once.
- **WHEN** `PromptInput` is disabled
  **THEN** its input reports disabled and refuses focus/typing presses, its
  send mark reports disabled, and no Stop mark renders.
- **WHEN** `PromptInput` is loading
  **THEN** the send mark is replaced by a `button` named by `stopLabel`,
  Tab reaches it, and Space calls `onStop` once.

## Requirement: Disclosures report state and toggle from the keyboard
- **WHEN** `Reasoning`, `Tool`, `StepRow`, `StepGroup`, `Trace`, `StackTrace`
  or `Subagent` renders
  **THEN** its trigger has `role="button"`, an accessible name (the summary /
  tool title / step label / trace title / subagent name) and
  `accessibilityState.expanded` matching whether its body is shown; Space and
  Enter toggle it and the body mounts/unmounts.
- **WHEN** `StepGroup` has a custom `summary`
  **THEN** the summary is the trigger's accessible name (the default summary
  concatenates its text with the diff stats; no separate label prop exists).
- **WHEN** `QuestionnaireChoice` has element children (View/Text)
  **THEN** its accessible name concatenates the choice title, description and
  shortcut (an accessible label is set only when `children` is a string).
- **WHEN** `ModelSelector` or `ComposerPick` opens its popup
  **THEN** the rows are reachable by Tab + Space and Escape closes the popup;
  arrow-key roving over the menu rows is not bound yet.
- **WHEN** `TurnStatus` has children
  **THEN** it is a `status` with `expanded` state toggled by Space; without
  children it is a `status` with no `expanded` state.

## Requirement: Decision, popup and selection controls are keyboard reachable
- **WHEN** `Confirmation` renders
  **THEN** it has `role="alert"` named by its title, both actions are
  `button`s (Deny first), Tab reaches each, Space decides, the decision
  replaces both buttons, and a reset restores the pending card.
- **WHEN** an `AskCard` has `onAnswer`
  **THEN** options are `button`s activated by Space; without `onAnswer` the
  options report disabled and refuse presses.
- **WHEN** `ModelSelector` or `ComposerPick` has keyboard focus
  **THEN** its trigger is a `button` with `expanded` state, Space opens the
  popup (model rows are `menuitem`s with `selected`, effort pills are
  `radio`s with `checked`), Tab+Space chooses and closes, and Escape closes
  without choosing.
- **WHEN** `Sources`, `Context` or `InlineCitation` has keyboard focus
  **THEN** Space opens its disclosure/popover, Escape closes it, the Context
  trigger reports its percent as `accessibilityValue`, and the citation's
  Open source action fires `onOpenSource`.
- **WHEN** `Questionnaire` / `FileTree` have keyboard focus
  **THEN** `radiogroup`/`radio` roles carry `checked` and disabled choice
  refusal, `treeitem` roles carry `selected`, and Space activates the focused
  radio / file.
- **WHEN** `Checkpoint`, `Suggestion`, `CodeBlockCopyButton`,
  `AttachmentAction`, `Tag`, `Bubble` or `BubbleReactions` have keyboard focus
  **THEN** Space activates them, live state updates, and the copy button
  reports `Copied` with the clipboard written.

## Requirement: Reduced-motion static frames
- **WHEN** reduced motion is on and unpaused `Aurora`, `Particles`,
  `BorderBeam`, `SpotlightCard`, `CountUp`, `BlurText` and the running AI parts
  render
- **THEN** advancing the clock and waiting produce zero ops/commits/layouts,
  the canvases and statuses remain visible, `CountUp` lands at the new value
  at once and `BlurText` units stay at opacity 1.
- **WHEN** reduced motion is off
- **THEN** the same fixture's frame work grows across two consecutive intervals.

## Requirement: Preview state honesty for AI entries
- **WHEN** `Attachment` declares `error`
  **THEN** the specimen renders the destructive card edge, failure description
  and error readout instead of the done card.
- **WHEN** `Composer` declares `loading`
  **THEN** the specimen renders the Stop mark and the stopped/stoppable
  readout.
- **WHEN** `PromptInput` declares `disabled`/`loading`
  **THEN** the specimen disables the field and send mark, and in loading shows
  the Stop mark which reports stopped when pressed.
- **WHEN** the catalog matrix is rendered
  **THEN** all 137 declared states over 54 multi-state entries mount in
  `PreviewStates.fixture.tsx`.
