# Tasks: fix-sg-collapsible-bare

- [x] `src/sg/kit/navigation.tsx`: add `CollapsibleVariant`, `variant?: CollapsibleVariant` (default `"framed"`), `collapsibleFrameStyle`, `collapsibleRowRadius`, `COLLAPSIBLE_FRAME_INSET`; framed one-face panel + concentric row (8) + icon tile concentric(8, 1); bare root no face and control-radius row (11).
- [x] Preview: manifest `Collapsible` variants `framed`/`bare`; specimen bare in a host `Card`; en/zh-CN `catalog.variant.framed`/`bare`.
- [x] Tests: `nav.fixture.tsx` bare specimen in host panel; `nav.test.tsx` one-face/concentric/bare style assertions and toggle; `panel.test.tsx` framed→bare variant switch (717 tests / 77 files).
- [x] Contract gate rule (y): 11 probes + 11 self-test cases (713 → 724 self-checks).
- [x] Docs: `AGENTS.md` bullet + counts; `INTEGRATION.md` navigation + next-release migration note; README ×12 test counts.
- [x] Gates: `nsh check`, `nsh test .` (717/77), `nsh build`, every `scripts/check-*.mjs` + self-tests, `lint-solid-glass --root .`, `git diff --check`.
- [x] Archive after PR merge (PR #186 merged `6c4317f` on 2026-12-29; archived `2026-12-29-fix-sg-collapsible-bare`); consumer side bumps pin and migrates the 5 call sites to `variant="bare"` inside existing cards (or drops the outer card for framed).
