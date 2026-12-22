# Tasks: feat-sg-consumer-components

- [x] Additive `InputGroup` inline orientation in `src/sg/kit/ai.tsx`:
  `orientation?: "stacked" | "inline"` default `"stacked"` (composer padding 8,
  gap 7, column unchanged); inline single-line frame (row, gap 8, height 36,
  paddingHorizontal 11, same field/rim/focus edge, 0.55 disabled fade);
  borderless inner input (34 pt, 14 pt ink); `inline-start`/`inline-end` addons
  as prefix/suffix attachments (`flexShrink: 0`, no 26 pt strip); internal
  `InputGroupContext`; `InputSurface` / `InputGroupAddon` keep stacked behavior.
- [x] New `src/sg/kit/consumer.tsx` with `Item`, `ItemGroup`, `ItemSeparator`,
  `Listbox` (single/multiple, group headings, empty slot, keyboard through
  `keymap` `forFocus` bindings, disabled skipped, clamped ends), `Status`,
  `PasswordInput`, `PageHeader`; prop/item/tone/label types exported; barrel
  re-exports from `src/sg/index.ts`.
- [x] `MenuSectionHeading` in `src/sg/kit/overlays.tsx` (muted non-focusable
  small-caps header row) and the Menu specimen uses it.
- [x] `src/sg/kit/consumer.fixture.tsx` + `consumer.test.tsx` (10 tests) and
  InputGroup inline coverage; all `nsh test` files pass (450 tests / 54 files).
- [x] Preview: manifest entries `Item`, `Listbox`, `Status`, `PasswordInput`,
  `PageHeader`; InputGroup `stacked`/`singleLine` variants; `Menu` covers
  `MenuSectionHeading`; live specimens in display/selection/forms/navigation/
  batch2/ai; en/zh-CN locale copy; panel/helpers counts updated (131 entries /
  269 components / 34 modules).
- [x] Gates: `check-kit-contracts.mjs` consumer/InputGroup/MenuSectionHeading
  rules + non-confounded self-test probes (149 checks); `check-kit-coverage`
  clean; all other gates run clean.
- [x] Docs: INTEGRATION inventory + prose + additive migration note on top of
  `sg-v2.1.1`; AGENTS.md consumer-components section; preview README; README×12
  counts (269 / 131 / 450 / 54 / 34).
- [x] Validation: `nsh check`, `nsh test ./src/sg/kit/consumer.test.tsx`,
  `nsh test .`, `nsh build`, all repository gates with `--self-test`,
  `git diff --check`; explicit-path commit with the identity marker.
