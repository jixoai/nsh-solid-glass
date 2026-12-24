# Tasks: feat-sg-model-selector-slots

Additive `ModelSelector` extensions on top of `sg-v2.5.0` (first-consumer
alignment Slice C: session vs tenant read-only comparison, reset, facts,
provider logo via `renderOption`, registry note/empty/error, controlled open).
Merged via PR #154 and released in `sg-v2.6.0` (archived).

- [x] `src/sg/kit/ai.tsx`: `ModelSelectorSlots` (`header?`/`empty?`/`note?`/`footer?`),
  `ModelSelectorOptionState` (`selected: () => boolean`, `active: () => boolean`,
  `disabled: boolean`), `ModelSelectorProps` additive `open?`/`onOpenChange?`/
  `slots?`/`renderOption?`; shared `internalOpen` + `open()` following `props.open`,
  `setOpen(next)` (uncontrolled write guard + `onOpenChange?.(next)`), `choose`
  closing through `setOpen(false)`, a controlled-open false effect clearing
  `active`/`inside`; four `computed` slot memos; `ModelOptionContent` default row
  content and an `If when={Boolean(props.renderOption)}` row-content switch
  keeping the row's role/testID/press/state/defaults. (Done.)
- [x] Preview: `ModelSelector` entry variants `default`/`slots`/`custom`
  (`catalog.variant.slots`/`custom`), `ModelSelectorSpecimen(props)` in
  `src/preview/specimens/ai.tsx`, `catalog.spec.ai.modelScope`/
  `modelRegistryNote`/`modelFooterFacts`/`modelReset`/`modelCurrent`/
  `modelSelectedTag` en + zh-CN keys; `panel.test.tsx` live variant test. (Done.)
- [x] Live tests: `src/sg/kit/model-selector-slots.fixture.tsx` +
  `src/sg/kit/model-selector-slots.test.tsx` (6 tests: controlled open reports,
  slot order/reactivity, `renderOption` content + reactive selected A↔B + press,
  disabled roving + Enter + effort keys, empty registry). (Done.)
- [x] Contract gate: additive ModelSelector probes (props, controlled open,
  slot memos, `renderOption` contract, frozen defaults, no hex) + 19 self-test
  negatives → 316 self-checks. (Done.)
- [x] Docs: `AGENTS.md` AI Elements bullet, `INTEGRATION.md` AI elements section
  + next-release migration note (sg-v2.5.0 pin text frozen), `src/preview/README.md`
  counts/variants, README×12 test counts, this OpenSpec change. (Done.)
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test .` (607 tests /
  66 files), `nsh build`, every `scripts/check-*.mjs` (+ `--self-test`),
  `lint-solid-glass.mjs --root .`, `gen-icon-data.mjs --check`,
  `check-upstream-pin.mjs --local`, `git diff --check`. (Done.)
- [x] Commit explicit paths with the marker
  (`🤖jixoai/nsh-solid-glass@tube95⌨️`); PR #154 opened, reviewed (MERGE),
  follow-up `d864844` (header swap, non-empty empty-slot branch, no sleep
  waits); merged and released in `sg-v2.6.0`.
