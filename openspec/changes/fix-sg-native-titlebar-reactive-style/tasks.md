# Tasks: fix-sg-native-titlebar-reactive-style

- [x] Read issue #141 (body + comments) and the consumer bisect evidence.
- [x] Audit all three public shells + kit `TitleBar` + `SmallWindow` for
  `titleBar()` reads in `TitleBar` host styles.
- [x] Snapshot the bar height once in the component body in
  `src/sg/native-shell.tsx`, `src/sg/layout.tsx`, `src/sg/unified-shell.tsx`
  (`barHeightInitial` + `barHeight = () => barHeightInitial`) and in the kit
  `TitleBar` (`src/sg/kit/layout.tsx` `titleBarStyle(height)` + snapshot).
- [x] Add `src/sg/native-shell-header.fixture.tsx` +
  `src/sg/native-shell-header.test.tsx` (slot `Btn` presses, headless + native
  macOS; base red, fixed green).
- [x] Add contract gate rule (i) in `scripts/check-kit-contracts.mjs` with 7
  self-test probes (bar-height snapshot in all three shells and kit `TitleBar`,
  exactly one `titleBar().height` read); self-checks 174 → 181 (on the rebased main after PR #143).
- [x] Update AGENTS.md shell bullets and current-state counts (522 tests / 58
  files, 175 self-checks); README ×12 counts; keep frozen `sg-v2.2.0`
  migration notes untouched.
- [x] Record the trade-off (post-mount system bar-area/safe-area changes not
  followed; native `TitleBar` reflows its own controls) and the pre-existing
  appearance-toggle quirk as a follow-up in the proposal/spec.
- [x] Restore the official nsh 0.11.0 install, confirm version, run native
  macOS verification on 0.10.1 and 0.11.0 (base red / fixed green on both),
  and re-run all gates on 0.11.0.
- [x] Commit explicit paths with identity marker and push branch
  (`fix/sg-native-titlebar-reactive-style`); no PR.
