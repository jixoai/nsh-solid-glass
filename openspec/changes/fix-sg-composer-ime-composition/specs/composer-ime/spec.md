# Composer IME composition gating spec

## Requirement: composition starts without changing the draft or submitting
- **WHEN** an input method starts a composition in the `Composer` or
  `PromptInput` input (`nsh/base` `onCompositionChange({ composing: true })`)
- **THEN** the controlled draft/value is unchanged, no `onChange`/`onSubmit`
  fires, `onCompositionChange(true)` is reported by the component, and the
  composer's submit gate is closed.

## Requirement: submit and send are refused while composing
- **WHEN** a programmatic submit (the return key as `submitBehavior` says) or
  a send-button press arrives while a composition is active
- **THEN** `onSubmit` is not called. (Measured nsh 0.11.0: the programmatic
  submit ends the composition synchronously and calls `onSubmit` with the
  pre-commit value; the send press leaves the composition open and calls
  `onSubmit`. The kit refuses both.)

## Requirement: the composition-end turn is still gated
- **WHEN** `onCompositionChange({ composing: false })` fires
- **THEN** the component reports `onCompositionChange(false)` immediately and
  `blocked()` stays true for the rest of the current macrotask, so a submit
  delivered in that turn is refused; the gate releases on the next timer and a
  later send works normally. The native `onCompositionChange` timer is cleared
  on unmount.

## Requirement: keyboard Enter commits natively
- **WHEN** a keyboard Enter is pressed during an active composition
- **THEN** the input commits the marked text (`onChange`) and ends the
  composition without firing `onSubmit` (nsh 0.11.0 native behaviour); the
  next Enter or Send delivers the committed text.

## Requirement: the AIChatView default composer inherits the gate
- **WHEN** `AIChatView` renders its default composer (`onSubmit={() =>
  controller().submit()}`)
- **THEN** the kit `Composer` gate prevents the controller/transport from
  receiving a submit while composing; a host `slots.composer` owns its own
  gating.

## Requirement: additive reporting props
- **WHEN** a host passes `onCompositionChange?: (composing: boolean) => void`
  to `Composer`, `PromptInput`, `InputGroupInput` or `InputGroupTextarea`
- **THEN** it receives the boolean composition state; existing props and
  defaults are unchanged.

## Requirement: measured and pinned
- **WHEN** the contract gate runs
- **THEN** rule (k) pins `compositionGate`'s composing/pending-end/timer
  cleanup/blocked shape, the gate wiring and `blocked()` submit refusal in
  both composers, the `InputSurface` boolean forwarding and both prop docs
  (20 self-test cases; contract gate 282 self-checks). The live tests use
  `app.compose` on nsh 0.11.0 and cover Composer, PromptInput and the
  `AIChatView` default composer (589 tests in 64 files).
