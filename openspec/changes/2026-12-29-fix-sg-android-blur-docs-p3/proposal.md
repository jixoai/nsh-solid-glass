# Change: fix PR #182 review P3 wording — blur-capable fallback is web only, Windows fallback is blur-less

On top of `sg-v2.10.0` + archived PR #182 (`b93dae6`). Docs-only closing of the
three non-blocking P3 wording notes recorded in the PR #182 delta review
(comment 8168852738). No `src/sg/**`, theme, motion, runtime or version change;
715 tests / 77 files, contract gate 713 self-checks unchanged.

## Why

1. **"web, Windows fallback" is wrong for blur-capable fallback.** `resolveNativeGlass` is
   `nativeGlass ?? (idiom !== "terminal" && systemGlassAvailable(os))` and
   `systemGlassAvailable("windows") === true`, so a default Windows host takes the
   native branch (`windows={{ backdrop: { material: "blur" } }}` on a transparent
   window / Mica path). A Windows host that passes `nativeGlass={false}` has
   `explicitNativeGlass === false` → `sidebarBlurCapable(false)` is false (opaque
   `nativeSidebarTint(true)`) and `floatingChromeStyle` returns `floatingChrome(true)`
   (opaque, no blur). So the blur-capable non-native fallback is **web only**; every
   other non-native fallback (`nativeGlass={false}` on any OS, Linux/GTK, Android,
   terminal, GPUI) is blur-less opaque. `AGENTS.md:98/104` and
   `INTEGRATION.md:490/1554/1572/1775` say "web, Windows fallback".
2. **`research/liquid-glass.md:423`** attributes `floatingChrome(true)` selection only
   to `liveBlurBlocked()` (Linux/GTK, Android, terminal) and omits GPUI /
   `nativeGlass={false}` hosts, which select it through `explicitNativeGlass === false`
   in `floatingChromeStyle`.
3. **`INTEGRATION.md:1554`** "translucent `foreground` tint" is loose for AppShell's
   `token("sidebar")` fill (the next paragraph `1572-1574` names the actual fills).

## What changes

- Reword the blur-capable fallback list to **web** (non-native fallback) in
  `AGENTS.md:98/104` and `INTEGRATION.md:490/1554/1572/1775`; add Windows only as
  `nativeGlass={false}` (blur-less opaque) alongside GPUI, Linux/GTK, Android and
  terminals.
- `research/liquid-glass.md:423`: `floatingChrome(true)` is selected by the shell when
  `liveBlurBlocked()` (Linux/GTK, Android at every API level in nsh 0.11.1 —
  longbridge/nsh#8715 — a terminal) **or** `nativeGlass={false}` (a GPUI embed or any
  host that opts out of native glass, including Windows fallback).
- `INTEGRATION.md:1554`: name the sidebar fills accurately (AppShell `token("sidebar")`,
  NativeShell `sidebarFill()`, UnifiedShell `sidebarFill(false)`), keeping the
  dark/light description as a parenthetical only for the tinted fallback.
- Keep the docs guard clean (`check-kit-contracts` 713, HEAD 0 problems); frozen notes
  verbatim.

## Out of scope

- PR #182 body line 13 refresh (already merged; optional metadata edit via `gh pr edit`).
- The 200-char guard-window note and cross-line boundary stay as documented.
- README screenshot recapture (blocked while the screen is locked).
