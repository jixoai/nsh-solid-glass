# Disabled normalized controls spec

## Requirement: disabled normalized controls are visibly dimmer

- **WHEN** `GlassCheckbox`, `GlassRadio`, `GlassNumberInput` or `GlassSwitch`
  is rendered with `disabled`
- **THEN** the control differs from its enabled face: the Checkbox indicator
  and label/detail, the Radio ring/dot and label/detail, the NumberInput frame
  field/stepper buttons, and the Switch track, label and detail all render at
  `opacity` 0.55 (matching `Input`/`Textarea`/`Select`), applied once without
  compounding.
- **WHEN** the `disabled` prop changes after mount (signal-backed)
- **THEN** the dimmed style follows reactively; nsh/base still exposes the
  disabled accessibility state and refuses presses.

## Requirement: RadioGroup per-radio disabled

- **WHEN** a `GlassRadio` inside a `GlassRadioGroup` is disabled
- **THEN** its row renders the disabled dim treatment while the group keeps
  its existing API (no group-level disabled prop added).

## Requirement: NumberInput disabled and spent states

- **WHEN** `GlassNumberInput` is disabled with a value inside `min`/`max`
- **THEN** the frame, text and both stepper buttons dim at 0.55 through the
  frame opacity.
- **WHEN** the value is at `min`/`max` while enabled
- **THEN** the spent stepper keeps its existing 0.38 opacity; while disabled it
  uses the 0.55 frame dim without multiplying 0.38 into a second dim.

## Requirement: switch divider only for labeled rows

- **WHEN** a `GlassSwitch` has no label and no detail (bare control)
- **THEN** it paints no top border/divider, whether or not `first` is set.
- **WHEN** a `GlassSwitch` has a label or detail and `first` is not set
- **THEN** the row divider is painted; `first` removes it.

## Requirement: mount tests prove the contract

- **WHEN** the headless `nsh test` suite runs
- **THEN** tests assert the resolved disabled opacity for each control and its
  text, the reactive toggle, the accessible disabled flags, the NumberInput
  spent/disabled interaction, and the divider presence/absence for labeled and
  label-less switches.
