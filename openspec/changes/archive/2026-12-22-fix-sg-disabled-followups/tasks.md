# Tasks: fix-sg-disabled-followups

- [x] Add optional `accessibilityLabel?: string` to `GlassSwitch` and pass `props.accessibilityLabel ?? (props.label || undefined)` to the inner `Switch`; document the fallback near the code.
- [x] Apply `disabledOpacity(props.disabled)` once at the `GlassField` frame (with `opacity` in its `motion()` property list), `GlassOtpInput` row (`style` opacity + `motion()`), and `GlassSlider` root (`style` opacity + `motion()`); read the prop inside the JSX style binding for signal-backed reactivity.
- [x] Extend `controls-states.fixture.tsx` / `controls-states.test.tsx`: Field/OtpInput/Slider enabled, disabled and signal-backed rows (0.55 once, enabled 1, accessible state, press refusal); `GlassSwitch` accessible names and detail-only divider/copy; disabled-at-max `GlassNumberInput` increment spent/disabled assertions.
- [x] Verify the Preview `disabled` specimens for GlassField/OtpInput/Slider/Switch now dim (headless probe, removed after measuring); no new copy or API needed.
- [x] Update `INTEGRATION.md` Forms note to list Field/OtpInput/Slider among dimming controls and document `GlassSwitch.accessibilityLabel`.
- [x] Run `nsh check`, `nsh test .`, `nsh build` and every `scripts/check-*` / `lint-solid-glass` gate; update README test counts; commit.
