# Change: Solid Glass shortcut recorder (`GlassShortcutInput` / `ShortcutInput`)

Additive public surface on top of `sg-v2.4.3`: a Solid Glass wrapper for
`nsh/base` 0.11.0's `ShortcutInput`, the one base component that had no
wrapper, Preview entry, test or INTEGRATION row. The change is additive; no
existing prop, default, surface, token or motion constant changes, and the
`SG_VERSION` / `nsh.json` pin stays `sg-v2.4.3` (runtime nsh `0.11.0`).

## Why

nsh 0.11.0's `nsh/base` `ShortcutInput` is a headless shortcut recorder: focus
starts recording, the next key with its modifiers becomes the value and the
app's own shortcuts are suspended meanwhile. It draws nothing beyond the value
text, so a settings screen that needs a shortcut field had to hand-draw the
frame. Every other normalised control has a Solid Glass wrapper
(`GlassSwitch`/`GlassField`/`GlassNumberInput`/`GlassOtpInput`/`GlassSlider`
plus their plain aliases); the shortcut recorder was the gap.

## What changes

- **`src/sg/controls.tsx` — `GlassShortcutInput`** (exported from the barrel
  through the explicit `./controls` list): the shared glass field around
  `nsh/base` `ShortcutInput`. Spreads `...glassFieldStyle()` (control radius
  11 continuous, field fill, rim/edge/contact shadow), `height: 36`,
  `paddingHorizontal: 12`, `fontSize: 14`, the single `0.55` disabled fade
  through `disabledOpacity`, a `focus-line` edge while recording through
  `focusStyle={{ ...fieldFocus(false), ...motion(MOTION.base, MOTION.ease,
  "boxShadow, opacity") }}`, and `class="truncate text-foreground
  data-empty:text-muted-foreground"` — the base renders its own display text
  (`⌃⇧T`/`⌘K` on Apple platforms, `Ctrl+Shift+T` elsewhere) and projects
  `data-empty`, so the value wears `foreground` and an empty placeholder
  `muted-foreground` (the root `style` sets no `color`, which would override
  the class). Props: `value?: string`, `defaultValue?: string`,
  `onChange?: (value: string) => void` (the base `({ value }) => …` event
  flattened to the kit's plain string), `placeholder?: string` (English
  `"Record shortcut"` default), `disabled?: boolean`,
  `accessibilityLabel?: string`, `onFocus?: () => void`,
  `onBlur?: () => void`, `testID?: string`, `style?: ViewStyle`; `value` and
  `defaultValue` pass `null` when omitted (uncontrolled), and the accessible
  node is the base `role="button"` root (label from `accessibilityLabel`, else
  the displayed text). Copy is prop-driven; the module keeps no i18n import
  and no literal hex.
- **`src/sg/kit/base.tsx`** aliases `ShortcutInput = GlassShortcutInput`
  beside the other normalized controls (`Switch`, `Checkbox`, `Radio`,
  `RadioGroup`, `NumberInput`, `OtpInput`, `Slider`, `Progress`), importing
  it from `../controls`; the barrel exposes both names. The `nsh/base`
  `ShortcutInput` is imported as itself in `controls.tsx` (no name collision
  in the barrel).
- **Preview**: `form` entry `ShortcutInput` (`covers: ["ShortcutInput",
  "GlassShortcutInput"]`; tags `field`/`shortcut`/`keyboard`; source
  `src/sg/controls.tsx GlassShortcutInput · nsh/base ShortcutInput`; variants
  `default` (`ctrl+shift+t`) and `empty`; states `default`/`disabled` —
  recording is not declared because the base has no `autoFocus` prop, so a
  headless `recording` state would be a look-alike default). New
  `ShortcutInputSpecimen` in `src/preview/specimens/forms.tsx` (controlled
  signal, live `onChange`, `disabled={state === "disabled"}`, localized
  placeholder/label/note/hint) registered in `formRenderers`; new en + zh-CN
  keys under `catalog.entry.ShortcutInput.*` and `catalog.spec.shortcut.*`.
- **Tests**: `src/sg/controls-shortcut.fixture.tsx` +
  `src/sg/controls-shortcut.test.tsx`, 9 live tests: alias identity; menu
  label (`⌃⇧T`/`⌘K` on macOS), placeholder muted ink vs filled ink, custom
  placeholder and the 36 pt / radius 11 / 3-layer frame; focus starts
  recording, lights the `focus-line` edge, blur stops it and Tab moves on;
  disabled dims once at 0.55, refuses presses and reports disabled; controlled
  value and uncontrolled `defaultValue`; recording (`ctrl+k`, `shift+a`),
  Escape keeps the value, Backspace clears and the placeholder returns;
  click-to-record on an empty recorder plus Backspace; blur when another
  control takes focus. Recording needs the headless engine to deliver raw key
  presses to the focused view, which only the Linux simulated platform does,
  so behaviour tests open `platform: "linux"` (labels `Ctrl+K`/`Shift+A`);
  display and focus tests open `platform: "macos"`.
- **Contract gate** (`scripts/check-kit-contracts.mjs`, rule (l), 15 probes + 15 self-test cases): `GlassShortcutInput` sits on the base
  `ShortcutInput`, spreads `glassFieldStyle()`, is 36 pt / paddingHorizontal 12
  / 14 pt, dims disabled through `disabledOpacity`, keeps the `data-empty:`
  muted placeholder and sets no root `color`, reuses `fieldFocus(false)` with
  `motion(MOTION.base, MOTION.ease, …)`, flattens `onChange`, defaults
  `value`/`defaultValue` to `null` and the placeholder to English, forwards
  `testID`/`disabled`/`accessibilityLabel`/`onFocus`/`onBlur`, carries no
  literal hex; and `base.tsx` aliases `ShortcutInput = GlassShortcutInput`
  with the import. Self-checks 282 → 297.
- **Docs / counts**: `AGENTS.md` adds the Shortcut recorder bullet and moves
  the live counts to 275 public components / 135 Preview entries / 600 tests
  in 65 files / 297 self-checks; `INTEGRATION.md` updates the controls and
  kit rows, the normalized alias list, the disabled-face and `GlassShortcutInput`
  recipe and adds a next-release migration note (leaving the `sg-v2.4.3` pin
  text frozen); `src/preview/README.md` and README ×12 counts; `gallery.test.tsx`
  state-matrix pin 56 multi-state entries / 88 non-default pairs / 144 cells
  and `panel.test.tsx` rail count 135.

## Limitations (recorded honestly)

- Recording behaviour is verified on nsh 0.11.0's headless Linux engine (the
  simulated platform that delivers raw key presses to a focused view) and the
  display/focus behaviour on headless macOS; a physical keyboard and IME-driven
  recording on a real host are not verified here.
- The display typography (`⌃⇧T` on Apple platforms, `Ctrl+Shift+T` elsewhere,
  generated from `nsh/keymap`) is the runtime's own; the wrapper does not
  transform it.
- The base has no `autoFocus`, so the Preview does not declare a `recording`
  state; a host that needs a focused-on-mount recorder focuses the root after
  mount.
- Modifier-only key presses change nothing and are checked with
  `keyboard.down`/`up` (the test API has no standalone modifier press).

## Capabilities

### New Capabilities
- `shortcut-input`: the `GlassShortcutInput` / `ShortcutInput` wrapper,
  Preview entry, tests and contract rules.

### Modified Capabilities
- none.
