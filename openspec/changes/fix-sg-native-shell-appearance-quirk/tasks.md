# Tasks: fix-sg-native-shell-appearance-quirk

- [x] Reproduce the quirk headless and on native macOS with
  `src/sg/native-shell-header.fixture.tsx` / `.test.tsx` (press the appearance
  toggle, then the four slot buttons and the sidebar collapse control; base red
  on nsh 0.10.1 `b799cb0` and 0.11.0 `02c8f4f`).
- [x] Identify the root cause: eager scheme-reactive style call at the
  `barFrame` call site makes the top-row child effect re-run on a toggle,
  replacing the native `TitleBar` node and dropping nested Rust-component
  presses (same family as #141); `AppShell` passes its bar style through a
  component props getter, `UnifiedShell`'s bar style reads only layout values.
- [x] Fix `src/sg/native-shell.tsx`: lazy `barFrame` style accessor
  (`style: () => object`, `style={style()}` inside the `TitleBar`), called with
  the `sidebarBarStyle`/`toolbarBarStyle` accessors; keep the terminal branch
  lazy on its plain `View`; keep all rendered styles identical.
- [x] Extend `src/sg/native-shell-header.test.tsx` with the appearance-toggle
  step (slot buttons + sidebar collapse/expand across the toggle and back).
- [x] Add contract gate rule (j) in `scripts/check-kit-contracts.mjs` with 5
  self-test probes (eager style param, eager call, non-getter TitleBar style,
  missing accessor call); self-checks 181 → 186 (197 → 202 after rebasing on the AI a11y follow-up).
- [x] Write OpenSpec change `fix-sg-native-shell-appearance-quirk`
  (proposal, spec, tasks — unarchived).
- [x] Update AGENTS.md (#141 bullet records the follow-up as fixed, rule (j),
  counts 524 tests / 58 files and 202 self-checks on the rebased branch), INTEGRATION.md (shell
  section lazy bar-frame paragraph + migration note), README ×12 counts;
  frozen `sg-v2.2.0` migration notes untouched.
- [x] Verify native macOS base red / fixed green on nsh 0.10.1 and 0.11.0 and
  headless on 0.11.0; confirm no orphan host/GUI processes remain.
- [x] Run `nsh check`, `nsh test .`, `nsh build`, all repository gates +
  `--self-test`, `git diff --check`; commit explicit paths with identity
  marker and push branch `fix/sg-native-shell-appearance-quirk`; no PR.
