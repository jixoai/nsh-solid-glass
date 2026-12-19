# Tasks: feat-sg-v1.5.1-icon-names

- [x] Add `eye`, `eye-off`, `filter` to `scripts/gen-lucide.mjs` and regenerate `src/sg/lucide.ts` (generated table 141 → 144; source list 126 → 129).
- [x] Extend `icon.fixture.tsx` + `Icon.test.tsx` typed membership and rendering checks for the three names.
- [x] Bump `src/sg/version.ts` and `nsh.json` to `1.5.1`; reconcile README/AGENTS/INTEGRATION current pin wording.
- [x] Run `nsh check`, `nsh test .`, `nsh build`, all lint gates + self-tests, `gen-lucide --check`, upstream pin.
- [x] Independent review MERGE (P0=0, P1=0); PR #63 merged (`d6c506b`); tag `sg-v1.5.1` cut at this archive commit; release/Pages/#62/consumer notification completed in the release cut.
