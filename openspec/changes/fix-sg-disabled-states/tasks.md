# Tasks: fix-sg-disabled-states

- [x] Add one disabled opacity rule (`opacity: 0.55` + `motion` opacity) to `GlassCheckbox`, `GlassRadio`, `GlassSwitch` row and `GlassNumberInput` frame in `src/sg/controls.tsx`; read `props.disabled` inside the JSX style binding for reactivity.
- [x] `GlassSwitch`: remove track `disabled:opacity-40` so the row dims once; paint the row divider only when a label/detail is present and `first` is not set; document the divider rule near the code (`label` optional for bare switches).
- [x] `GlassNumberInput`: suppress the spent 0.38 button opacity while disabled so frame 0.55 dims once; keep spent dimming for enabled buttons.
- [x] Add fixture/headless tests (mount style/style-opacity assertions; disabled vs default; RadioGroup; reactive toggle; accessible state; label-less Switch no divider; `first` removes labeled divider).
- [x] Update `INTEGRATION.md` with the disabled dim and switch divider rule; verify Preview disabled states need no new copy; run all gates (`nsh check`, `nsh test .`, `nsh build`, all `scripts/check-*`, lint) and commit.
