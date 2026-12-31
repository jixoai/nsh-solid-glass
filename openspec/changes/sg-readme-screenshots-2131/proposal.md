# Change: refresh the README screenshots from the live macOS host on sg-v2.13.1 / nsh 0.11.1

Docs/assets-only patch on top of `sg-v2.13.1` (`989bed5`). No `src/**`, API, theme, motion, locale, script, catalog, gate or version change.

## Why

The 12 README screenshots (`docs/screenshots/*.webp`) were last captured 2026-12-29 on `sg-v2.10.0` / nsh 0.11.1 — title chips `Solid Glass v2.10.0` / `NSH 0.11.1`, 139 preview entries. The current release is `sg-v2.13.1` (since `sg-v2.12.0`: PreviewPanel bounded bay scroll + `layer="container"`, `ChartStatCard` with 140 preview entries, `Collapsible` bare/framed, and `sg-v2.13.0`: NativeShell Windows left sidebar + NavPage back contract + Preview NavStack specimen). The README states every image is a live build of this repository, so the images are stale evidence of the current release. The screen is unlocked (`IOConsoleLocked` false) and `reduceTransparency` / `reduceMotion` are clearable (the first recapture attempt ran with them on and was discarded as flat, material-free evidence), so the recapture is possible now.

## What changes

- Re-capture the same 12 logical views from the live native macOS host (`scripts/capture-macos.sh`, nsh 0.11.1 `9b9260c` CLI, 1440×900 @2x → 2880×1800 PNG): `preview-light`, `preview-dark`, `controls-light`, `forms-light`, `navigation-light`, `progressive-blur-light`, `overlays-dark`, `collections-dark`, `ai-dark`, `effects-dark`, `native-shell-light` (`NSH_SG_SHELL=native`), `unified-shell-dark` (`NSH_SG_SHELL=unified`); `NSH_SG_APPEARANCE=light` for the light group and `dark` for the dark group; `layout` page with the shell env switches for the two shell views.
- Screen-share rule (Owner 2026-12-28): window-contained `screencapture -x -o -l<windowid>` only (never full-screen `screencapture`); verify `IOConsoleLocked` false before and after; warp the pointer off the app window (`swift -e 'import CoreGraphics; CGWarpMouseCursorPosition(CGPoint(x: 2555, y: 1435))'`) before captures and use a short watcher that re-warps if the pointer enters the raised `nsh-macos-host` window (no stray hover panes / scrollbars / scrolled rails).
- Accessibility prefs: nsh's macOS PlainBlur strips its material sublayers under Reduce Transparency, so the captures require `reduceTransparency` = 0 and `reduceMotion` = 0 (`defaults read com.apple.universalaccess` + `NSWorkspace.shared.accessibilityDisplayShouldReduceTransparency/…Motion`) before each group; both are toggled off in System Settings for the capture and restored to their original values (1/1) afterwards. Verify the material signature in the inspected images: the 8-layer ProgressiveBlur stack's hero text is visibly blurred (mean |dL/dx| ≈ 0.55 vs ≈ 6.6 on sharp text), the chrome/sidebar composite carries varied colour (455/327 unique colours in the blank titlebar vs 336/175 flat) and the sidebar bottom ramp fades the next row (`SHOWCASE`) instead of cutting it crisply.
- Convert each 2880×1800 PNG to 1200×750 WebP with `cwebp -q 82` (`sips -Z 1200` first) and overwrite `docs/screenshots/<name>.webp` in place; keep the README ×12 table structure, alt text and file names unchanged; confirm all 12 stay 1200×750 and reasonable total size (~573 KB).
- Update the current-tree evidence lines in `AGENTS.md` (Components Preview bullet `**README screenshots:**`) and `INTEGRATION.md` (§5 measured-hosts paragraph) to the new date / `sg-v2.13.1` / nsh 0.11.1 `9b9260c` / title chips `Solid Glass v2.13.1` / `NSH 0.11.1` / 140 preview entries (ChartStatCard); keep the web/Windows/narrow evidence boundary sentence and all frozen history verbatim. Do not touch version claims, counts or other bullets.
- OpenSpec `sg-readme-screenshots-2131`.

## Non-goals

- No src/API/theme/motion/locale/script/catalog/gate/version change; no README ×12 copy change besides none (images only); no window resizing or layout changes.
