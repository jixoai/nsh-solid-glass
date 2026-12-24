# Tasks: feat-sg-shortcut-input

Solid Glass wrapper for `nsh/base` 0.11.0 `ShortcutInput`. Additive on top of
`sg-v2.4.3`; merged via PR #153 and released in `sg-v2.5.0` (archived).

- [x] `src/sg/controls.tsx`: `GlassShortcutInput` over `nsh/base`
  `ShortcutInput` — `...glassFieldStyle()`, 36 pt, paddingHorizontal 12,
  fontSize 14, `truncate text-foreground data-empty:text-muted-foreground`
  class (no root `color`), `focusStyle={{ ...fieldFocus(false), ...motion(
  MOTION.base, MOTION.ease, "boxShadow, opacity") }}`, `disabledOpacity`
  0.55; props `value`/`defaultValue` (null default), `onChange(value: string)`
  (base event flattened), `placeholder` (`"Record shortcut"` default),
  `disabled`, `accessibilityLabel`, `onFocus`, `onBlur`, `testID`, `style`;
  no i18n import, no literal hex.
- [x] `src/sg/kit/base.tsx`: import `GlassShortcutInput` and alias
  `export const ShortcutInput = GlassShortcutInput;`; `src/sg/index.ts`
  exports `GlassShortcutInput` in the explicit `./controls` list (the barrel
  exposes both names).
- [x] Preview: `form` entry `ShortcutInput` (`covers: ["ShortcutInput",
  "GlassShortcutInput"]`, tags, `source`, variants `default`/`empty`, states
  `default`/`disabled` — no dishonest `recording` state); `ShortcutInputSpecimen`
  in `src/preview/specimens/forms.tsx` + `formRenderers`; en + zh-CN keys
  `catalog.entry.ShortcutInput.*` and `catalog.spec.shortcut.*`.
- [x] Live tests: `src/sg/controls-shortcut.fixture.tsx` +
  `src/sg/controls-shortcut.test.tsx` (9 tests: alias identity, menu label /
  placeholder ink / frame, focus edge + blur + Tab, disabled 55% + press
  refusal, defaultValue + controlled display, recording / Shift / Escape /
  Backspace, click-to-record, blur on another control); both export names
  named in the test file for kit coverage.
- [x] Contract gate: rule (l) in `scripts/check-kit-contracts.mjs` — 15
  probes + 15 self-test cases, 282 → 297 self-checks; update state-matrix pin
  (56 entries / 88 pairs / 144 cells) and `panel.test.tsx` rail count (135).
- [x] Docs: `AGENTS.md` Shortcut recorder bullet + counts (275/135/600/65/297),
  `INTEGRATION.md` rows/alias recipe/disabled face + next-release migration
  note (leaving `sg-v2.4.3` pin text frozen), `src/preview/README.md` +
  README ×12 counts; OpenSpec change `feat-sg-shortcut-input` (not archived).
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .`,
  `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`),
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `check-upstream-pin.mjs --local`, `git diff --check`.
- [x] Commit explicit paths with the release marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); PR #153 opened, reviewed (MERGE),
  follow-ups committed (`df8c15b`: Delete-clear test, measured-only docs, dead
  fixture signal removed); merged and released in `sg-v2.5.0`.
