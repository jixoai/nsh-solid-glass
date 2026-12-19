# Tasks: feat-sg-v1.5.1-icon-names

- [x] Add `eye`, `eye-off`, `filter` to `scripts/gen-lucide.mjs` and regenerate `src/sg/lucide.ts` (141 → 144).
- [x] Extend `icon.fixture.tsx` + `Icon.test.tsx` typed membership and rendering checks for the three names.
- [x] Bump `src/sg/version.ts` and `nsh.json` to `1.5.1`; reconcile README/AGENTS/INTEGRATION current pin wording.
- [x] Run `nsh check`, `nsh test .`, `nsh build`, all lint gates + self-tests, `gen-lucide --check`, upstream pin.
- [ ] Independent review (MERGE), merge PR, archive this change, tag `sg-v1.5.1`, publish Release + Pages, close #62 and notify the consumer.
