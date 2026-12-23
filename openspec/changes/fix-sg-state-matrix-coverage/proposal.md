# Change: preview state-matrix honesty and interaction coverage (issue #33 Batch 3, slice 1)

## Why

Issue #33 Batch 3 asks for per-component state-matrix, keyboard, accessibility
and reduced-motion coverage. An audit of the Components Preview and the kit's
test suite found seven places where the declared matrix and the rendered
specimen disagreed, plus untested keyboard, accessibility and reduced-motion
paths:

- `Command`'s `empty` state passed the same `emptyText` in both branches, so the
  declared state rendered the default list (overlays specimen).
- `Alert` declared `error` and `Empty` declared `empty`, but neither specimen
  read `props.state`; both rendered their default look.
- `OtpInput` declared `error` but the specimen never passed an error; the state
  was a look-alike default.
- `Switch`, `Checkbox`, `Radio`, `Tabs`, `Popover`, `Dialog`, `Input`,
  `Textarea` and `Select` declared `hover`/`focus` that their specimens never
  rendered; `GlassField` declared `focus` with no focused frame.
- `MorphSwitch` handled `disabled` in its specimen but the manifest declared
  only `default`; `Link` has a real `disabled` prop that the specimen ignored.
- No catalog-wide test rendered every declared `(entry, state)` pair, so a
  state could stop mounting without a failing test.
- Dialog/ConfirmDialog roles, DropdownMenu/Select/Toolbar keyboard behaviour,
  control roles and values, and reduced-motion frames for `NumberFlow`,
  `BlurReveal` and the Solid AI rAF owners were not asserted directly.

## What changes

- Preview honesty (specimens only; no production `src/sg/**` change):
  `Command` starts the `empty` state with a non-matching controlled query so the
  real empty pane renders; `Alert` renders a destructive alert with its own
  failure copy for `error`; `Empty` renders a compact no-action block for
  `empty`; `OtpInput` renders the destructive error line and readout for
  `error`; `GlassField` holds the exported `glassFieldStyle({ focused: true })`
  frame for `focus`; `Input` and `Textarea` focus the real field with
  `autoFocus` for `focus`; `Link` and `MorphSwitch` honor `disabled` (and
  MorphSwitch declares the state).
- Manifest removes the `hover`/`focus` declarations no specimen can express
  faithfully for Switch, Checkbox, Radio, Tabs, Popover, Dialog, Input,
  Textarea and Select (their states are now refused with the generic reason),
  adds `Link` `disabled` and `MorphSwitch` `disabled`.
- Catalog-wide state test: `PreviewStates.fixture.tsx` renders every declared
  state of every entry with more than one state (49 entries, 129 pairs) and
  `gallery.test.tsx` asserts each cell mounts; `panel.test.tsx` adds live
  checks for the changed specimens.
- Interaction coverage in existing test files: dialog/confirm roles + Escape,
  dropdown menu keyboard and roles, toast label; Select Down/Enter/Escape;
  Switch/Checkbox/Radio/NumberInput/Slider keyboard and control roles
  (`controls-keyboard.fixture.tsx`); toolbar roving focus and accessible tree;
  reduced-motion frames for `NumberFlow`, `BlurReveal` and Solid AI
  `StatusGlyph`/`RollingNumber`/`DotLoader`.
- Bilingual en/zh-CN copy for the new specimen readouts under the existing
  catalog trees; identical key trees and placeholders.
- Docs/counts: README ×12 and AGENTS current-state counts move from 479 to 492
  tests in 55 files; frozen `sg-v2.2.0` migration notes in INTEGRATION are not
  edited.

## Non-goals

- No public API, component, theme-token or runtime change.
- No new Preview entries, variants or components; catalog stays 132 entries /
  270 components / 35 modules.
- No version bump or release tag.

## Success criteria

- Every declared state of every multi-state entry mounts a live specimen and
  the changed specimens render visibly different content for their state.
- `nsh check`, `nsh test .` (492 tests in 55 files), `nsh build` and every
  repository gate plus its `--self-test` are green.
- No production `src/sg/**` file changes.
