# Disabled normalized controls spec

## Requirement: disabled Field, OtpInput and Slider are visibly dimmer

- **WHEN** `GlassField`, `GlassOtpInput` or `GlassSlider` is rendered with
  `disabled`
- **THEN** it differs from its enabled face at `opacity` 0.55 (matching
  `Input`/`Textarea`/`Select`), applied once at the frame (`GlassField`), row
  (`GlassOtpInput`) or root (`GlassSlider`) so the icon/input/trailing, cells/
  groups/caret and groove/range/thumb inherit the dim without compounding.
- **WHEN** the `disabled` prop changes after mount (signal-backed)
- **THEN** the dimmed style follows reactively; nsh/base still exposes the
  disabled accessibility state and refuses presses.

## Requirement: Switch accessible name

- **WHEN** a `GlassSwitch` has a `label`
- **THEN** its inner `Switch` is named by `label` unless an explicit
  `accessibilityLabel` is supplied.
- **WHEN** a `GlassSwitch` is bare or detail-only
- **THEN** `accessibilityLabel` names it for screen readers (the explicit prop
  wins; a labeled row falls back to `label`).

## Requirement: detail-only switch divider and copy

- **WHEN** a `GlassSwitch` has a `detail` and no `label`
- **THEN** it renders the detail copy, keeps the row divider unless `first`
  is set, and exposes the accessible name (explicit `accessibilityLabel`).

## Requirement: NumberInput spent dim is symmetric at min and max

- **WHEN** the value is at `max` while enabled
- **THEN** the increment stepper keeps its 0.38 spent opacity and the
  decrement stays at 1.
- **WHEN** the control is disabled at `max`
- **THEN** the frame and both steppers dim once at 0.55 without multiplying
  the spent 0.38.

## Requirement: mount tests prove the contract

- **WHEN** the headless `nsh test` suite runs
- **THEN** tests assert the resolved disabled opacity for Field/OtpInput/
  Slider and their parts, the reactive toggle, the accessible disabled flags,
  the Switch accessible names (label fallback, explicit label, detail-only),
  the detail-only divider height, and the disabled-at-max NumberInput stepper
  opacity.
