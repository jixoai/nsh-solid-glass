# State matrix and interaction coverage spec (issue #33 Batch 3, slice 1)

## Requirement: Preview matrix honesty
- **WHEN** an entry declares `empty` for `Command`
- **THEN** the specimen renders a controlled non-matching query and the palette
  shows its real empty text instead of the default command rows.
- **WHEN** an entry declares `error` for `Alert` or `OtpInput`
- **THEN** `Alert` renders a destructive alert with its own failure title,
  description and readout, and `OtpInput` renders the destructive error line
  and an error readout.
- **WHEN** an entry declares `empty` for `Empty`
- **THEN** the specimen renders a compact block with no action button and its
  own readout.
- **WHEN** a state cannot be expressed faithfully by a specimen
- **THEN** (`hover`/`focus` on Switch, Checkbox, Radio, Tabs, Popover, Dialog,
  Input, Textarea, Select; `focus` on GlassField except the focused frame
  recipe) the manifest refuses the state rather than rendering a look-alike
  default.
- **WHEN** an entry declares `focus` for `GlassField`
- **THEN** the specimen holds the exported `glassFieldStyle({ focused: true })`
  outer line; and `Input`/`Textarea` focus their real field with `autoFocus`.
- **WHEN** `Link` or `MorphSwitch` are disabled
- **THEN** the manifest declares `disabled`, the specimens pass the real
  `disabled` prop, and the live readout changes.
- **WHEN** any entry with more than one declared state is rendered
- **THEN** every declared state mounts a live specimen in
  `PreviewStates.fixture.tsx` and `gallery.test.tsx` asserts every cell.

## Requirement: Interaction, accessibility and reduced-motion coverage
- **WHEN** a Dialog, ConfirmDialog or Toast opens
- **THEN** tests assert the `dialog`/`alertdialog` roles and accessible labels,
  Escape dismisses the dialog, and the toast carries its accessible name.
- **WHEN** a DropdownMenu or Select has focus and the user presses keys
- **THEN** Down/Enter chooses (Select reports the new value readout) and Escape
  closes without changing the value.
- **WHEN** Switch, Checkbox, RadioGroup, NumberInput or Slider have keyboard
  focus
- **THEN** Space toggles/selects, and arrow keys step or move the selection;
  the controls expose `switch`/`checkbox`/`radio`/`spinbutton`/`adjustable`/
  `progressbar` roles with values.
- **WHEN** a Toolbar has focus
- **THEN** it is one focus stop, arrows skip disabled items, Space/Enter run
  the focused item, and its accessible tree exposes the toolbar role, groups
  and disabled state.
- **WHEN** reduced motion is on
- **THEN** `NumberFlow` lands at the new value at once, `BlurReveal` snaps to
  its visible/hidden opacity without transition, and Solid AI
  `StatusGlyph`/`RollingNumber`/`DotLoader` hold static frames with no rAF
  work growth.
