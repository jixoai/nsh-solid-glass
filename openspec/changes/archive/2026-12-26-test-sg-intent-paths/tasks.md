# Tasks: test-sg-intent-paths

Merged via PR #166 and released in `sg-v2.9.9` (archived).

Test/docs-only patch on top of `sg-v2.9.8` closing the recorded `onItemIntent` platform-path gap. No production code, theme/motion/runtime/version change.

- [x] Extend `src/sg/intent.fixture.tsx` so a test can render `NativeShell` for the Windows strip and phone-tab paths without changing the existing rail/sidebar tests. The fixture keeps `NSH_SG_INTENT_SHELL=native` and gains `NSH_SG_INTENT_MOBILE=1` → `forceMobile` on `NativeShell`, because a headless iOS/Android phone has no mouse to hover with and moves no Tab focus; the phone idiom still opens at 420×850 with no extra switch.
- [x] Add `src/sg/intent.test.tsx` live tests: Windows strip hover/focus intent + press navigates; phone bottom bar intent (hover + Tab focus on the forced phone layout at 420×850 on a desktop engine) + press navigates; phone idiom (`platform` omitted → iOS) press navigates and reports no intent.
- [x] Prove each assertion discriminates without leaving changes: temporarily removing the strip row's `onMouseEnter`/`onFocusIn` failed the Windows test, removing the phone tab's `onMouseEnter`/`onFocusIn` failed the forced-phone test, and removing the phone tab's `onPress` failed the phone-idiom test; `src/sg/native-shell.tsx` was restored byte-for-byte (`git status` clean for it) after each mutation.
- [x] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test src/sg/intent.test.tsx` (6/6), `nsh test .` (688 tests / 75 files), `nsh build`, all `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`, `gen-icon-data --check`, `check-upstream-pin --local`, `git diff --check`.
- [x] Docs: the `feat-sg-lazy-page-loading` limits in `AGENTS.md` now name the measured Windows-strip and phone-bottom-bar coverage and the phone-idiom hover/focus boundary; `INTEGRATION.md` carries a `test-sg-intent-paths` test note with the same measured facts; README ×12 current-tree counts 685 → 688; frozen release clauses untouched.
- [x] Commit explicit paths with the marker (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `test/sg-intent-paths`.
