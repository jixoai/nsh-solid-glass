# Tasks: fix-shell-android-back-fallback

Patch on top of `sg-v2.9.13` (Owner/consumer report 2026-12-28). No theme/motion/runtime/version change.

- [x] Investigate Android drawer fallback in all three shells and `backdropBlurAvailable` API-level gap; verify nsh 0.11.1 `BackHandler` and headless `app.back()` semantics in the nsh repo (`element/back.rs`, `element/ambient.rs`, `platform_modules.rs`, `headless/mod.rs`).
- [x] `progressive-blur.tsx`: `androidApiLevel()` + `backdropBlurAvailable()` Android API 31+ gate; `shell-core.tsx`: `sidebarBlurCapable(explicitNativeGlass)`.
- [x] AppShell: `drawerOpaque = () => !nativeGlass`, opaque `nativeSidebarTint(true)` on the drawer panel and band (`sg-shell-drawer-band`), ramp to `"off"` while open, opaque docked rail without blur on blur-less/nativeGlass=false backends.
- [x] NativeShell: `drawerOpaque`, opaque inner drawer panel with clear outer wrapper, ramp to `"off"` while open, `sidebarBlurCapable` on the docked panel/band.
- [x] UnifiedShell: `overlayOpaque = () => overlay() && !nativeGlass`, opaque overlay sidebar with ramps off, `sidebarBlurCapable` for docked.
- [x] Add `onBack?: () => boolean` to `AppShellProps`/`NativeShellProps`/`UnifiedShellProps`; one `BackHandler.on("press")` listener per shell in an `effect` (close own overlay first + return true; else `props.onBack?.() === true`), cleanup on unmount; UnifiedShell reports `onCollapsedChange(true)` on back close.
- [x] Extend tests without changing the 715 tests / 77 files count: `layout.test.ts`, `native-shell.test.tsx`, `sidebar-blur.test.tsx`, `intent.fixture.tsx`, `intent.test.tsx`.
- [x] Contract gate rule (x): 14 probes + 20 self-test cases (640 → 660 self-checks), fixing rule (w) base checks to accept `sidebarBlurCapable` and updating old fixtures.
- [x] Docs: `AGENTS.md`, `INTEGRATION.md` shared contract + next-release migration note + current-tree counts, `research/platform-matrix-0.10.md` fallback rules; OpenSpec `fix-shell-android-back-fallback`.
- [x] Gates: `nsh check`, `nsh test .` (715/715 in 77 files), `nsh build`, every `node scripts/check-*.mjs` (+ `--self-test`), `node scripts/lint-solid-glass.mjs --root .` (+ `--self-test`), `git diff --check`.
- [ ] Commit(s) with `🤖jixoai/nsh-solid-glass@tube95⌨️`, push branch `fix/shell-android-fallback`, open PR against `main` (base `20b322d`); do NOT merge/tag/release.
