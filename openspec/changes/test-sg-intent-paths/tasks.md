# Tasks: test-sg-intent-paths

Test/docs-only patch on top of `sg-v2.9.8` closing the recorded `onItemIntent` platform-path gap. No production code, theme/motion/runtime/version change.

- [ ] Extend `src/sg/intent.fixture.tsx` so a test can render `NativeShell` for the Windows strip and phone-tab paths without changing the existing rail/sidebar tests.
- [ ] Add `src/sg/intent.test.tsx` live tests: Windows strip hover/focus intent + press navigates; phone bottom bar intent (hover if headless supports it, else focus) + press navigates.
- [ ] Gates with nsh 0.11.0 (`02c8f4f`): `nsh check`, `nsh test src/sg/intent.test.tsx`, `nsh test .`, `nsh build`, all `scripts/check-*.mjs` (+ `--self-test`), `lint-solid-glass --root .`, `git diff --check`.
- [ ] Docs: narrow the `feat-sg-lazy-page-loading` limits wording in `AGENTS.md` / `INTEGRATION.md` truthfully; counts updated if tests/files change (README ×12 etc.); frozen history untouched.
- [ ] Commit explicit paths with the marker (`🤖jixoai/nsh-solid-glass@tube95⌨️`); push `test/sg-intent-paths`.
