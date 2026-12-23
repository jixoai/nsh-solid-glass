# Tasks: fix-sg-unified-bar-frame-lazy

- [x] Reproduce the residual UnifiedShell bar-host rebuild headless and on
  native macOS with `src/sg/unified-shell-header.fixture.tsx` /
  `.test.tsx` (`setViewport` 1280 → 1100: base commits twice with `Remove`/
  `Create` of the `unified-sidebar-bar` `TitleBar` pane; fixed commits once).
- [x] Identify the root cause: the eager `{ width: sidebarWidth(), height:
  barHeight() }` style object at the `barFrame` call site reads
  `windowSize()`/`insets()`, tying the controls child effect to window width;
  a resize re-runs it and replaces the native `TitleBar` node. `AppShell`'s
  `style={barStyle()}` and the kit `TitleBar`'s inline style are props getters
  and were not changed.
- [x] Fix `src/sg/unified-shell.tsx`: lazy `barFrame` style accessor
  (`style: () => object`, `style={style()}` inside the `TitleBar` and the
  terminal `View`), call sites pass `() => ({ width: sidebarWidth(), height:
  barHeight() })` and `() => ({ flex: 1, height: barHeight() })`; keep
  `barHeightInitial` and rule (i) intact.
- [x] Add `src/sg/unified-shell-header.fixture.tsx` + 4 regression tests in
  `src/sg/unified-shell-header.test.tsx` (wide presses; wide resize single
  commit + presses + toggle; narrow-breakpoint resize presses; sidebarWidth
  clamp resize presses), headless and `nsh test --target macos`.
- [x] Extend contract gate rule (j) in `scripts/check-kit-contracts.mjs` to
  UnifiedShell with 6 self-test probes; self-checks 202 → 208.
- [x] Write OpenSpec change `fix-sg-unified-bar-frame-lazy` (proposal, spec,
  tasks — unarchived).
- [x] Update AGENTS.md (#141 bullet + rule (j), counts 568 tests / 61 files,
  208 self-checks), INTEGRATION.md (bar-style section UnifiedShell paragraph,
  residual sentence marked fixed in the next release, migration note wording
  without a tag, frozen `sg-v2.2.0` notes untouched), README ×12 counts.
- [x] Run `nsh check`, `nsh test .`, `nsh build`, all repository gates +
  `--self-test`, `git diff --check`; commit explicit paths with identity marker
  and push branch `fix/sg-unified-bar-frame-lazy`; no PR.
