# Change: disabled face and accessible name follow-ups on normalized controls (#122)

## Why

The independent review of PR #120 (#118 disabled-state fix) found three
non-blocking P2 follow-ups:

- `GlassSwitch` passes `accessibilityLabel={props.label}` to `nsh/base`
  `Switch`; a bare switch (no `label`) or detail-only switch exposes an empty
  accessible name and has no way to supply one.
- `GlassField`, `GlassOtpInput` and `GlassSlider` forward `disabled` to
  `nsh/base` but paint no disabled face — the same invisible-disabled class as
  #118. The Preview `GlassField` disabled specimen is identical to default.
- Minor test gaps: a detail-only `GlassSwitch` fixture/test row (divider +
  rendered detail + accessible name) and a disabled-at-max `GlassNumberInput`
  assertion (increment side spent, symmetric with the tested at-min decrement).

## What Changes

- **`GlassSwitch.accessibilityLabel?: string`**: passed to the inner
  `Switch` as `props.accessibilityLabel ?? (props.label || undefined)`, so a
  bare or detail-only switch can be named while labeled rows fall back to
  `label`. Additive API; existing callers are unchanged.
- **Disabled visuals** through the shared `disabledOpacity(props.disabled)`
  rule (0.55, matching `Input`/`Textarea`/`Select`), applied once at the right
  level and read inside the JSX style binding so signal-backed `disabled`
  follows after mount:
  - `GlassField`: the frame (`opacity` + `motion()` property list gains
    `opacity`); icon, input and trailing inherit one dim.
  - `GlassOtpInput`: the row's `style` (`opacity` + `motion()`); cells, groups
    and the single input inherit one dim, never a per-cell second opacity.
  - `GlassSlider`: the root `style` (`opacity` + `motion()`); groove, range
    and thumb inherit one dim.
- **Preview**: the existing `disabled` states for `GlassField`, `OtpInput`,
  `Slider` and `Switch` now render the dimmed face; no new copy or API.
- **Tests**: extend `controls-states.fixture.tsx` / `controls-states.test.tsx`
  with Field/OtpInput/Slider enabled, disabled and signal-backed rows
  (effectiveOpacity 0.55 once, enabled 1, accessible disabled state, reactive
  toggle), the detail-only and labelled-bare `GlassSwitch` rows (divider,
  detail text, accessible name), and the disabled-at-max `GlassNumberInput`
  stepper assertions.
- **Docs**: `INTEGRATION.md` Forms note lists Field/OtpInput/Slider among the
  controls that dim and documents `GlassSwitch.accessibilityLabel`.

## Impact

Public `src/sg/controls.tsx` visual behaviour plus one additive optional prop;
no theme token, motion token, runtime pin or release version change.
