# Tasks: fix-sg-preview-bay-scroll-and-scoped-dialog

Issue #189 (upstream lane for the consumer issue #737). Additive on top of `sg-v2.11.0`.

- [x] `src/sg/preview/panel.tsx`: `BAY_MIN_HEIGHT = 170` / `BAY_MAX_HEIGHT = 420`; bounded `well()` bay with inner `Scroll` `${prefix()}-bay-scroll`; bounded root/right column and rail (`flexGrow: 1, flexShrink: 1, minHeight: 0`, rail `maxHeight: 540`).
- [x] `src/sg/kit/overlays.tsx`: `DialogLayer = "window" | "container"`; additive `layer?: DialogLayer` on `DialogProps`, `ConfirmDialogProps`, `SheetProps`; `ScopedDialog`/`ScopedSheet` in-tree absolute layers (same pane/backdrop/role/name/description/close/testIDs; focus header Close; keymap Escape; backdrop press cancels; sheet keeps no title-bar band); default `"window"` unchanged on `BaseDialog`.
- [x] Tests: `src/sg/preview/preview-tall.fixture.tsx` + 2 `panel.test.tsx` tests; `src/sg/kit/container-layer.fixture.tsx` + `overlays.fixture.tsx` `CONTAINER LAYER` cell + 2 `overlays.test.tsx` tests. Suite 721 tests / 77 files.
- [x] Contract gate rule (z) 27 probes + 15 self-test cases → 739 self-checks; `--self-test` 739.
- [x] Docs: AGENTS.md bullet + counts; INTEGRATION.md overlays catalog, container-layer notes, PreviewPanel layout, next-release migration note, current-tree counts; README ×12 test counts; neutrality clean (no private kit name).
- [x] OpenSpec `fix-sg-preview-bay-scroll-and-scoped-dialog`.
- [x] Gates: `nsh check`, `nsh test .` (721/721 in 77 files), contract gate (+ self-test 739), coverage, corners, motion, i18n, neutrality, version, scroll gutter, lint, `git diff --check`.
- [ ] PR references #189 and the consumer issue #737; comment on #189 with findings and upstream nsh follow-up (no tag bump/merge in this lane).
