# AI family a11y limitations spec (issue #33 follow-up)

## Requirement: StepGroup names its disclosure

- **WHEN** `StepGroup` renders its folded summary line (two or more steps, or
  a running single step)
  **THEN** its trigger has `role="button"`, `accessibilityState.expanded`
  matching the open state, and an accessible name equal to the summary line
  (`summary`, or the `ranLabel`/`runningLabel` builder) — never the diff
  stats text that sits beside it.
- **WHEN** `StepGroup` is given `accessibilityLabel`
  **THEN** that string is the trigger's accessible name, while the visible
  summary line stays unchanged. When the group collapses to its single-step
  `StepRow` (one settled step), the row takes the same `accessibilityLabel`
  over the step label.

## Requirement: QuestionnaireChoice names itself

- **WHEN** `QuestionnaireChoice` has a string child and no
  `accessibilityLabel`
  **THEN** the child string is the radio/checkbox accessible name (unchanged).
- **WHEN** `QuestionnaireChoice` has element children and no
  `accessibilityLabel`
  **THEN** its accessible name is the concatenated child text (unchanged).
- **WHEN** `QuestionnaireChoice` is given `accessibilityLabel`
  **THEN** that string is its accessible name whatever the children are, and
  the checked/disabled state stays as before.

## Requirement: ModelSelector and ComposerPick popups rove

- **WHEN** `ModelSelector` or `ComposerPick` has its trigger focused and the
  popup open
  **THEN** ArrowDown/ArrowUp and Home/End move the keyboard focus across the
  enabled rows/options (skipping disabled ones, clamped at the ends), Enter or
  Space chooses the focused row once, and Escape closes the popup without
  choosing, returning focus to the trigger.
- **WHEN** a model or option is `disabled`
  **THEN** it refuses presses and is skipped by roving.
