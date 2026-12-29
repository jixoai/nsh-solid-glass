# Tasks: fix-sg-android-blur-docs-p3

Docs-only patch on top of `b93dae6` (sg-v2.10.0 + PR #182 archived). No `src/sg/**`, theme, motion, runtime or version change; 715 tests / 77 files, 713 contract self-checks unchanged.

- [x] `AGENTS.md:98` floating canvas fallback: `floatingChrome()` tint + blur on web (non-native fallback) only; `floatingChrome(true)` opaque on Linux/GTK, Android every API level in nsh 0.11.1 (longbridge/nsh#8715), terminal, GPUI and any `nativeGlass={false}` host (Windows included).
- [x] `AGENTS.md:104` sidebar fallback: blur-capable fallback = web (non-native); blur-less opaque (`nativeSidebarTint(true)`/`sidebarFill(true)`) = Linux/GTK, Android every API level, terminal, GPUI/`nativeGlass={false}` (including Windows `nativeGlass={false}`).
- [x] `INTEGRATION.md:490`, `:1554`, `:1572`, `:1775`: same split — blur-capable fallback is web; Windows default is native (`windows={{ backdrop }}`), Windows `nativeGlass={false}` is blur-less opaque. At `:1554` name the fill (`sidebar` / `sidebarFill()` / `sidebarFill(false)`) instead of the loose "translucent foreground tint".
- [x] `research/liquid-glass.md:423` `floatingChrome()` row: `floatingChrome(true)` selected when `liveBlurBlocked()` or `nativeGlass={false}` (GPUI/any opt-out, Windows fallback included).
- [x] Verify with `node scripts/check-kit-contracts.mjs` (+ `--self-test` 713), `nsh check`, `nsh test .` (715/77), all `scripts/check-*.mjs`, `lint-solid-glass --root .`, `git diff --check`.
- [x] Commit with `🤖jixoai/nsh-solid-glass@tube95⌨️` (`29fe333`), push branch `fix-sg-android-blur-docs-p3`, open PR #183 against main; independent review MERGE (P0/P1/P2=0, comment 8171244845) → rebase-merge `baff3bc` and archive `2026-12-29-fix-sg-android-blur-docs-p3`.
