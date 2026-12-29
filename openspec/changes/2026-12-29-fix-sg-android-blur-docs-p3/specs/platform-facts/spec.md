# Platform facts wording spec (PR #182 P3)

## Requirement: blur-capable non-native fallback is web only
- **WHEN** a current-tree doc describes the fallback split (`floatingChrome()` / `sidebarBlurCapable()`)
- **THEN** it says web is the blur-capable non-native fallback and that Windows default is native (`windows={{ backdrop }}`), while Windows `nativeGlass={false}`, Linux/GTK, Android (every API level in nsh 0.11.1, longbridge/nsh#8715), terminals and GPUI take the opaque blur-less fallback.

## Requirement: floatingChrome(true) selection is complete
- **WHEN** `research/liquid-glass.md` describes `floatingChrome(true)`
- **THEN** it lists both `liveBlurBlocked()` (Linux/GTK, Android, terminal) and `nativeGlass={false}` (GPUI or any opt-out, including Windows fallback).

## Requirement: docs guard stays clean
- **WHEN** `scripts/check-kit-contracts.mjs` and `--self-test` run
- **THEN** clean with 713 self-checks; no frozen note edited; no `src/sg/**`, theme, motion, runtime or version change; 715 tests / 77 files.
