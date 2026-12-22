# Change: consumer components (answer to issue #135)

Additive public surface for the small pieces a consumer application composes
on the Solid Glass layer, requested in GitHub issue #135: the Item row family,
an inline keyboard-navigable Listbox, Status, PasswordInput, PageHeader, the
InputGroup inline single-line orientation, and the MenuSectionHeading row.
The change is additive on top of `sg-v2.1.1`; no existing prop, default,
surface, token or motion constant changes.

## Why

A consumer app was hand-drawing rows, status lines, password fields, list
group headings and page headers on top of the kit (and the AI composer's
InputGroup only offered the stacked frame, not the single-line form row). The
public surface should cover those pieces once, on the shared tokens,
materials, corners and motion, so every app renders them the same way.

## API decisions

- `src/sg/kit/consumer.tsx` (34th public module, exported from
  `src/sg/index.ts`):
  - `Item` (`title`, `description?`, `leading?`, `trailing?`, `icon?`,
    `selected?`, `disabled?`, `onPress?`, `accessibilityLabel?`, `testID?`,
    `style?`): pressable `role="button"` row, `accessibilityState
    {selected, disabled}`, `corners(R.control)` (11), `hovered()`/`pressed`/
    `selected()`, 0.55 disabled fade, `motion(MOTION.base, MOTION.ease,
    "backgroundColor, boxShadow, opacity")`; `ItemGroup` (stacked column with
    optional muted heading `title`, `role="group"`); `ItemSeparator`
    (`token("border")` hairline).
  - `Listbox` (`items: readonly ListboxItem[]`, `value: string | string[] |
    null`, `onChange`, `multiple?`, `accessibilityLabel`, `disabled?`,
    `testID?`, `style?`, `empty?`; `ListboxItem = { id, label, description?,
    icon?, disabled?, group? }`): inline `role="listbox"` + `role="option"`
    rows, group headings from `item.group`. Focus is moved with `keymap`
    bindings (`down`, `up`, `home`, `end`, `enter`, `space`, `forFocus: true`)
    bound while an option of this listbox has focus; arrows are clamped at the
    first/last enabled option (no wrapping), disabled options are skipped,
    Home/End jump, Enter/Space select (single: `onChange(id)`, multiple:
    `onChange(nextArray)` toggling). The focused option wears `selected()`; a
    chosen option keeps `selected()` and shows a check.
  - `Status` (`label`, `tone?: "ok" | "warn" | "bad" | "muted" | "busy"`,
    `detail?`, `size?: "sm" | "md"`, `accessibilityLabel?`, `testID?`,
    `style?`): shared `Dot` (decorative) + label + optional muted detail,
    `role="status"`; `busy` reports `accessibilityState={{ busy: true }}` and
    `accessibilityLiveRegion="polite"`. No animation loop.
  - `PasswordInput` (`value`, `onChange`, `placeholder?`, `disabled?`,
    `error?`, `invalid?`, `size?`, `labels?: { reveal?: string; hide?: string }`,
    `accessibilityLabel?`, `testID?`, `style?`): kit `Input` with
    `masked={!revealed()}` and an eye/eye-off `IconButton` in its trailing
    slot (`Show password`/`Hide password` defaults,
    `accessibilityState.selected`, internal uncontrolled `revealed`), plus its
    own destructive error line.
  - `PageHeader` (`title`, `description?`, `eyebrow?: JSX.Element | string`,
    `leading?`, `actions?`, `style?`, `testID?`, `titleTestID?`): pure layout,
    `containerQuery` stacking actions under the title below 520 pt, title
    `role="header"` level 1 (22 pt bold).
- `src/sg/kit/ai.tsx`: `InputGroup` gains `orientation?: "stacked" |
  "inline"` (default `"stacked"`, unchanged composer frame padding 8 / gap 7);
  inline is the single-line form frame (row, gap 8, height 36,
  paddingHorizontal 11, same field/rim/focus edge/disabled fade); the inner
  input is borderless (34 pt, 14 pt ink), `InputGroupAddon` `inline-start`/
  `inline-end` become prefix/suffix attachments (`flexShrink: 0`, no 26 pt
  strip), block alignments keep the stacked strips. Internal
  `InputGroupContext` carries the orientation.
- `src/sg/kit/overlays.tsx`: `MenuSectionHeading` (`label`, `style?: TextStyle`,
  `testID?`), a muted non-focusable 10.5 pt small-caps heading row
  (`muted-foreground`, letterSpacing 0.5, padding 9/8/3, `role="header"` level
  3) for Menu/DropdownMenu/ContextMenu children.

## Tests, Preview and gates

- `src/sg/kit/consumer.fixture.tsx` + `consumer.test.tsx`: 10 live tests
  covering Listbox roles/keyboard/single/multiple/disabled/empty, Item
  press/selected/disabled/leading/trailing/group/separator, Status tones and
  busy live region, PasswordInput toggle/labels/typing/disabled error,
  PageHeader wide row vs narrow stack, and InputGroup inline (prefix/suffix
  on one row, typing, disabled fade, stacked unchanged).
- Preview: new entries `Item`, `Status` (display), `Listbox` (selection),
  `PasswordInput` (form), `PageHeader` (navigation); `Menu` covers
  `MenuSectionHeading`; InputGroup gains `stacked`/`singleLine` variants.
  Catalog 131 entries / 269 components / 34 modules; tests 449 / 54 files.
- Gates: `check-kit-contracts.mjs` adds 34 consumer/InputGroup/
  MenuSectionHeading probes (149 self-checks); `scripts/check-kit-coverage.mjs`
  stays clean without a new allowlist; i18n/corners/motion/neutrality/contrast
  unchanged.
- Docs: `INTEGRATION.md` inventory row + notes + additive migration note;
  `AGENTS.md` consumer-components section; preview README; README×12 counts.

## Out of scope

- `SmallWindow` belongs to another change/branch and is not touched here.
- No theme token, motion constant or runtime pin (`nsh 0.10.1` `b799cb0`) change;
  no new release tag in this change.
