# Tasks: fix-native-windows-left-rail

Owner 2026-12-29 (issue #198). Behavioural change on Windows only, on top of `sg-v2.12.0` (`fd32d9d`).

- [x] `src/sg/native-shell.tsx`: remove the `platform.os === "windows"` → `"horizontal"` branch from `mode()`; remove `"horizontal"` from `ShellMode`; remove `stripButton`/`navStrip`/`native-nav-strip`; drop the `mode() !== "horizontal"` toolbar-toggle exclusion; drop the unused `controlsInset`/`toolbarControlInset` import; update comments (sidebar still the left rail on Windows; Mica/nav strip mentions).
- [x] `src/sg/window.ts`: `nativeToolbarBrandShown` union/mode drops `"horizontal"`.
- [x] Tests/fixtures: `native-shell.test.tsx` (Windows left sidebar + collapse/expand + narrow drawer + caption reserve + Mica sidebar/band wash + sidebar fill), `native-shell-mica.fixture.tsx` comment, `intent.test.tsx` (Windows sidebar hover + Tab focus; first Tab stop is the sidebar collapse toggle), `window.test.ts` (`nativeToolbarBrandShown`, `toolbarControlInset` comment).
- [x] Contract gate rule (ab): `ShellMode` without `"horizontal"`, no Windows→horizontal branch, no `native-nav-strip`/`navStrip`/`stripButton`, mobile → drawer → pinned `mode()` chain, `nativeToolbarBrandShown` four-member union; 4 self-test negatives (restored branch, reused strip, union member, brand union); rule header + counts (800 → 804 self-checks).
- [x] Docs/locales: AGENTS.md bullet + route/matrix wording, INTEGRATION decision matrix/shared contract/secondaryNav/Mica/platform behaviour/next-release migration note, `locales/preview-catalog.en.yml` + `.zh-CN.yml` NativeShell summaries, README ×12 test counts (735 / 79).
- [x] Gates: `nsh check`, `nsh test .`, `check-kit-contracts` + `--self-test`, `check-kit-coverage`, `check-neutrality`, `check-corners`, `check-i18n`, `check-version`, `check-motion`, `check-scroll-gutter`, `lint-solid-glass --root .`, `git diff --check`.
- [x] PR to `jixoai/nsh-solid-glass` with marker `🤖jixoai/nsh-solid-glass@trade197⌨️`; no merge.

## Notes

- Tests: 735 tests in 79 files (was 734 / 79; `native-shell.test.tsx` adds the narrow Windows drawer test). Contract gate: 800 → 804 self-checks (rule (ab) 8 probes + 4 self-test cases).
- Limits: headless Windows simulation only — no real Windows host run. A new sg tag (e.g. `sg-v2.13.0`) is required for downstream consumers to bump their pinned submodule; do not bump `SG_VERSION`/`nsh.json` in this change.

- [x] PR #199 squash-merged `a801b88` (2026-12-31) after independent review VERDICT MERGE; released in `sg-v2.13.0` (release commit `379cf1c`, tag `sg-v2.13.0`); archived `2026-12-31-fix-native-windows-left-rail` on main.
