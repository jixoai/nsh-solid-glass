# Change: visible disabled state on normalized controls and label-less switch divider (#118)

## Why

Issue #118 (P1, verified on main `20c2676` / `sg-v2.0.0`): the normalized
controls in `src/sg/controls.tsx` forward `disabled` to `nsh/base` but do not
paint a disabled face.

- `GlassCheckbox` and `GlassRadio` are pixel-identical when disabled: the
  indicator/ring and the label/detail keep their enabled colours and opacity.
- `GlassRadioGroup` has no group state of its own, so each disabled radio
  inherits the same invisible disabled state.
- `GlassNumberInput` dims its stepper buttons only at min/max (`spent`), not
  when the field is disabled; the frame and text are unchanged.
- `GlassSwitch` dims only its track (`disabled:opacity-40`); the label and
  detail stay at full brightness.
- `GlassSwitch` paints `borderTopWidth: props.first ? 0 : 1` across its row
  even when the switch has no label or detail. A bare switch inside a
  right-aligned action row paints a stray ~46 pt divider stub, while the
  divider is meaningful only for a labeled settings row.

`Input`/`Textarea`/`Select` already dim by `opacity: 0.55` when disabled, so the
normalized controls were the remaining gap.

## What Changes

- One disabled rule across the normalized controls: a disabled
  `GlassCheckbox`, `GlassRadio`, `GlassSwitch` row and `GlassNumberInput` frame
  carry `opacity: 0.55` (matching `Input`/`Textarea`/`Select`) with the shared
  `motion()` opacity transition. The prop is read inside the JSX style binding
  so a signal-backed `disabled` updates after mount.
- `GlassSwitch`: the row opacity dims track, label and detail together; the
  track's separate `disabled:opacity-40` class is removed so the disabled
  treatment applies once (no double dim). `label` becomes optional (additive
  type widening for a bare switch); the row divider is painted only when a
  label or detail is present and `first` is not set, and a label-less switch
  drops the empty label column so it paints no top border/divider.
- `GlassRadioGroup`: no new group API; each disabled `GlassRadio` dims its own
  row through the unified rule.
- `GlassNumberInput`: the frame opacity dims the field and steppers once; the
  existing `spent` (min/max) `0.38` dimming stays for enabled buttons and is
  suppressed while disabled so disabled+spent does not dim twice.
- Tests: a `controls` fixture plus headless mount tests proving disabled style
  differences (Checkbox, Radio, RadioGroup, NumberInput, Switch track and
  label/detail), reactive disabled toggling, accessible disabled state, and
  the divider rule (labeled rows keep the divider; label-less bare switches
  paint none; `first` still removes it).
- Preview: the existing `disabled` states for Switch/Checkbox/Radio/NumberInput
  now render the dimmed face; no new copy or API. A short `INTEGRATION.md` note
  records the disabled dim and divider rule.

## Impact

Public `src/sg/controls.tsx` visual behaviour only; additive/no API change.
No theme token, motion token, runtime pin or release version change.
