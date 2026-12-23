# Change: AI family a11y limitations follow-up (issue #33)

## Why

The issue #33 AI-family a11y slice (#140) recorded three limitations it did
not fix because they needed a public-surface change:

- `StepGroup`'s disclosure trigger had `role="button"` but no explicit
  accessible name, so its name concatenated the summary text with the diff
  stats (`+2 −1`), and a caller could not localise a separate name.
- `QuestionnaireChoice` set `accessibilityLabel` only when `children` was a
  string; element children (a `Text` title + `QuestionnaireChoiceDescription`)
  produced a radio whose name was title + description + shortcut.
- `ModelSelector` and `ComposerPick` popups were reachable with Tab + Space
  but had no arrow-key roving over their rows.

## What changes

- Additive public props (no breaking change, no default change):
  - `StepGroupProps.accessibilityLabel?: string` — what screen readers call
    the disclosure; defaults to the summary line (`summary` or the
    `ranLabel`/`runningLabel` builder), never the diff stats text. A settled
    single-step group (rendered as one `StepRow`) forwards the label to the
    row's `accessibilityLabel` over the step label.
  - `QuestionnaireChoiceProps.accessibilityLabel?: string` — overrides the
    name; string children still default to the child string.
  - `ComposerPickOption.disabled?: boolean` and `ModelOption.disabled?:
    boolean` — disabled rows refuse presses and are skipped by keyboard roving.
- `ModelSelector` and `ComposerPick` popups rove with ArrowDown/ArrowUp (clamped
  at the ends) and Home/End over the enabled rows, choose the roved row with
  Enter/Space (bound through `keymap` + `forFocus`, the `Listbox` pattern),
  Escape closes back to the trigger, and focus returns to the trigger.
- Tests: `ai-a11y.fixture.tsx` + `ai-a11y.test.tsx` gain a labelled `StepGroup`,
  labelled/element `QuestionnaireChoice` cases and a live roving test (11 tests
  in the file); the existing trigger test keeps its Space/Tab/Enter contract.
- Gates: `check-kit-contracts.mjs` pins the StepGroup / QuestionnaireChoice
  names and the ModelSelector / ComposerPick roving bindings (197 self-checks).
- Docs: AGENTS.md, INTEGRATION.md migration note, `research/solid-glass-ai-parity.md`
  and the README ×12 counts.

## Non-goals

- No breaking public API change, no theme token, no motion token, no runtime pin
  change, no version bump or tag.
- `QuestionnaireChoice` does not derive a name from `children` elements: the
  kit has no text extraction from a JSX tree, so the caller passes
  `accessibilityLabel` (the demo and Preview specimens do).
