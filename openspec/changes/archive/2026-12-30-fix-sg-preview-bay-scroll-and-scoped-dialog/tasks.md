# Tasks: fix-sg-preview-bay-scroll-and-scoped-dialog

Issue #189 (upstream lane for the consumer issue #737). Additive on top of `sg-v2.11.0`.

- [x] `src/sg/preview/panel.tsx`: `BAY_MIN_HEIGHT = 170` / `BAY_MAX_HEIGHT = 420`; bounded `well()` bay (`minHeight: BAY_MIN_HEIGHT, maxHeight: BAY_MAX_HEIGHT, flexShrink: 1, overflow: "hidden"`) with inner `Scroll` `${prefix()}-bay-scroll`; bounded root/mid-row/right-column flex chain (`flexGrow: 1, flexShrink: 1, minHeight: 0`); wide rail stays at its natural height (no `alignSelf: stretch`/`flex: 1`, `maxHeight: 540`).
- [x] `src/sg/kit/overlays.tsx`: `DialogLayer = "window" | "container"`; additive `layer?: DialogLayer` on `DialogProps`, `ConfirmDialogProps`, `SheetProps`; `ScopedDialog`/`ScopedSheet` in-tree absolute layers (same pane/backdrop/role/name/description/close/testIDs; focus header Close; keymap Escape; backdrop press cancels; sheet keeps no title-bar band via `insetWindow={false}`); default `"window"` unchanged on `BaseDialog`; container layer ignores `animation`.
- [x] Tests: `src/sg/preview/preview-tall.fixture.tsx` (flexible root) + 2 `panel.test.tsx` tests (1000×900 cap, 1000×475/500×500 floor, 700×640 narrow and 500×640 compact picker/rail + scroll); `src/sg/kit/container-layer.fixture.tsx` (with ConfirmDialog) + `overlays.fixture.tsx` `CONTAINER LAYER` cell + 3 `overlays.test.tsx` tests (canvas containment, Tab, mocked title-bar band, focus). Suite 722 tests / 77 files.
- [x] Contract gate rule (z) 32 probes + 25 self-test cases → 749 self-checks; `--self-test` 749.
- [x] Docs: AGENTS.md bullet + counts; INTEGRATION.md overlays catalog, container-layer notes, PreviewPanel layout, next-release migration note, current-tree counts; README ×12 test counts; neutrality clean (no private kit name).
- [x] OpenSpec `fix-sg-preview-bay-scroll-and-scoped-dialog` (citations: `crates/nsh-core/src/core/focus.rs` lines 325/511 and `crates/nsh-platform-web/web/nsh.js` line 10913 at nsh v0.11.1 `9b9260c`; no upstream issue filed there yet, tracked on #189).
- [x] Gates: `nsh check`, `nsh test .` (722/722 in 77 files), `nsh build`, contract gate (+ self-test 749), coverage, corners, motion, i18n, neutrality, version, scroll gutter, lint, `git diff --check`.
- [x] PR references #189 and the consumer issue #737; comment on #189 with findings and upstream nsh follow-up (no tag bump/merge in this lane).

- [x] PR #191 squash-merged `b985f73` (2026-12-30); archived `2026-12-30-fix-sg-preview-bay-scroll-and-scoped-dialog` on main.
