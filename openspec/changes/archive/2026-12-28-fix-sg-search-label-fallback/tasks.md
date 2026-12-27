# Tasks: fix-sg-search-label-fallback

- [x] Implement the non-empty `fieldLabel()` fallback in `src/sg/kit/consumer.tsx`
  (empty/whitespace `accessibilityLabel`/`placeholder` fall through to `"Search"`).
- [x] Extend `src/sg/kit/search-field.fixture.tsx` and the existing live test in
  `src/sg/kit/search-field.test.tsx`; suite stays 715 tests / 77 files.
- [x] Update `scripts/check-kit-contracts.mjs` rule (v) probe + self-test negative;
  stays 12 probes + 12 self-test cases, 640 self-checks.
- [x] Docs: `AGENTS.md` SearchField bullet sentence + `INTEGRATION.md`
  next-release migration note; `sg-v2.9.12` notes and counts intact.
- [x] Gates on nsh 0.11.1: `nsh check`, `nsh test .`, `check-kit-contracts`
  (incl. `--self-test`), coverage, i18n, corners, motion, neutrality, version,
  lint, ai-parity, contrast, lazy loading.
- [x] Independent review: PR #174 comment 8132962431 — MERGE (P0/P1/P2=0; 3 P3 wording/test-gap notes; wording fixed in the archive commit).
- [x] Merge: rebase merge `ef7b72c` on main; released in `sg-v2.9.13`.
