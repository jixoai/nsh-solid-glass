# Shortcut recorder spec (`GlassShortcutInput` / `ShortcutInput`)

## ADDED Requirements

### Requirement: Glass field wrapper over nsh/base ShortcutInput

`GlassShortcutInput` in `src/sg/controls.tsx` (exported from the barrel) SHALL
wrap `nsh/base` `ShortcutInput` in the shared Solid Glass field frame.

#### Scenario: Shared frame and geometry

- **GIVEN** a `GlassShortcutInput` with a value
- **WHEN** it mounts
- **THEN** its root is 36 pt tall, has the control radius 11 with the
  continuous curve, the field fill (`glassFieldStyle()`) and the
  rim/edge/contact shadow layers, paddingHorizontal 12, fontSize 14, and the
  value text wears `foreground` ink.

#### Scenario: Empty placeholder ink

- **GIVEN** a `GlassShortcutInput` with `value=""` (or no value) and a
  placeholder, and another with a recorded value
- **WHEN** both render
- **THEN** the placeholder shows in `muted-foreground` through the base's
  `data-empty:` state class (the root style sets no `color`), and the recorded
  value shows in `foreground` ink as the base's display label (`⌃⇧T` on Apple
  platforms, `Ctrl+Shift+T` elsewhere). The default placeholder is English
  `"Record shortcut"`.

#### Scenario: Focus edge and disabled face

- **GIVEN** a `GlassShortcutInput` that takes focus (click or Tab)
- **WHEN** it starts recording
- **THEN** the root paints the `focus-line` outer edge through `focusStyle`
  (`fieldFocus(false)`) with `motion(MOTION.base, MOTION.ease, "boxShadow,
  opacity")`; on blur/Tab-away the default `field-edge` returns. A disabled
  wrapper dims once at `opacity: 0.55` (`disabledOpacity`), reports
  `disabled` to assistive technology and refuses presses; the dim is not
  compounded on the text child.

#### Scenario: Controlled and uncontrolled values

- **GIVEN** a `GlassShortcutInput` with `value` and a second with
  `defaultValue`
- **WHEN** both mount
- **THEN** the controlled one shows `value`'s display label and the
  uncontrolled one shows `defaultValue`'s; omitted `value`/`defaultValue` pass
  `null` to the base (uncontrolled). `onChange` receives a plain string — the
  keystroke text the base reports (`"ctrl+k"`), or `""` when cleared — not the
  base's `{ value }` event object. `onFocus`/`onBlur`/`accessibilityLabel`/
  `testID` forward to the base root; the accessible node is the base
  `role="button"` root, named by `accessibilityLabel` when given, else its
  displayed text.

### Requirement: Recording behaviour (the base owns it)

The wrapper SHALL NOT re-implement recording; it forwards the props so the
base `ShortcutInput` provides its documented behaviour.

#### Scenario: Recording, Escape and Backspace

- **GIVEN** a focused `GlassShortcutInput` on a platform whose headless
  engine delivers raw key presses to the focused view (Linux simulated
  platform)
- **WHEN** the user presses `ctrl+k`, then `shift+a`, then Escape, then
  Backspace
- **THEN** `onChange` receives `"ctrl+k"` then `"shift+a"` and the display
  updates (`Ctrl+K`, `Shift+A`); modifier-only presses change nothing and fire
  no `onChange`; Escape stops recording (blur) and keeps the value; Backspace
  alone clears it (`onChange("")`) and the placeholder returns.

#### Scenario: Click starts recording

- **GIVEN** an empty `GlassShortcutInput`
- **WHEN** it is pressed and a keystroke is pressed
- **THEN** the recorder focuses and records the keystroke; a second control
  taking focus fires the first one's blur.

### Requirement: Alias, Preview, tests and gates

- **WHEN** a consumer imports from `src/sg/index.ts`
- **THEN** both `GlassShortcutInput` and `ShortcutInput` are exported, and
  `ShortcutInput === GlassShortcutInput` (`src/sg/kit/base.tsx` aliases
  `ShortcutInput = GlassShortcutInput` beside the other normalized controls).
- **WHEN** the Preview `form` entry `ShortcutInput` is browsed
- **THEN** it covers `ShortcutInput` and `GlassShortcutInput`, declares
  variants `default`/`empty` and states `default`/`disabled` (recording is
  not declared: the base has no `autoFocus`), renders a live controlled
  specimen with localized placeholder/label/note/hint, and the en/zh-CN key
  trees match.
- **WHEN** the contract gate runs
- **THEN** rule (l) pins the wrapper's frame, focus, empty ink, disabled dim,
  onChange flattening, placeholder default, prop forwarding, no literal hex
  and the `ShortcutInput` alias, with self-test negatives firing 15 new
  checks (297 total).
- **WHEN** the gates run with nsh 0.11.0 (`02c8f4f`)
- **THEN** `nsh check`, `nsh test .`, `nsh build` and every `scripts/check-*.mjs`
  (+ `--self-test`), `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `check-upstream-pin.mjs --local` and `git diff --check` pass; `SG_VERSION`,
  `nsh.json` and the `sg-v2.4.3` pin stay unchanged.
